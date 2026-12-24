import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { analyzeCuttingListImage } from '../services/openai';
import { Loader } from '../components/Loader';
import { Download, FileSpreadsheet, FileImage } from 'lucide-react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { Project, Drawing, CuttingList } from '../types';

export const AnalyzePage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentDrawingIndex, setCurrentDrawingIndex] = useState(0);
  const [results, setResults] = useState<CuttingList[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  const loadProjectData = async () => {
    try {
      if (!projectId) return;

      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (projectError) throw projectError;

      const { data: drawingsData, error: drawingsError } = await supabase
        .from('drawings')
        .select('*')
        .eq('project_id', projectId);

      if (drawingsError) throw drawingsError;
      
      setProject(projectData);
      setDrawings(drawingsData);
      const result = await import('../../src/sampleresponse.json');
      // const result = await analyzeCuttingListImage(drawingsData[0].url);
      showPreviewData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project data');
    }
  };

  const analyzeCurrentDrawing = async () => {
    if (!drawings[currentDrawingIndex]) return;
    try {
      setAnalyzing(true);
      setError(null);
      // const result = await import('../../src/sampleresponse.json');
      const result = await analyzeCuttingListImage(drawings[currentDrawingIndex]?.url);
      showPreviewData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
      setAnalyzing(false);
    }
  };

  const showPreviewData = (result: any) => {
    try {
      const htmlContent = result.choices[0].message.content;
  
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlContent, 'text/html');
      const tables = doc.querySelectorAll('table');
  
      const allTablesData = Array.from(tables).map((table, tableIndex) => {
        const rows = table.querySelectorAll('tr');
  
        const items = Array.from(rows).slice(1).map((row, index) => {
          const cells = row.querySelectorAll('td');
          return {
            table_id: tableIndex + 1, // Identifies the table number
            serial_no: parseInt(cells[0]?.textContent || '0'),
            part_name: cells[1]?.textContent || '',
            width: parseInt(cells[2]?.textContent || '0'),
            height: parseInt(cells[3]?.textContent || '0'),
            quantity: parseInt(cells[4]?.textContent || '1'),
            thickness: cells[5]?.textContent || '',
            additional: cells[6]?.textContent || ''
          };
        });
  
        return { tableIndex: tableIndex + 1, items };
      });
  
      setPreviewData(allTablesData);
      setShowPreview(true);
      setAnalyzing(false);
    } catch (error) {
      console.error('Error parsing response:', error);
      setError('Failed to parse the analysis results');
      setAnalyzing(false);
    }
  };
  

  const handleItemUpdate = (index: number, field: string, value: any) => {
    setPreviewData(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };
  
  const saveToDatabase = async () => {
    try {
      setAnalyzing(true);
  
      const { data: existingList } = await supabase
        .from('cutting_lists')
        .select('*')
        .eq('project_id', projectId)
        .eq('section_number', String(currentDrawingIndex + 1))
        .single();
  
      let savedList;
  
      if (existingList) {
        const { error: deleteError } = await supabase
          .from('cutting_items')
          .delete()
          .eq('cutting_list_id', existingList.id);
  
        if (deleteError) throw deleteError;
  
        savedList = existingList;
      } else {
        const { data: newList, error: listError } = await supabase
          .from('cutting_lists')
          .insert([{
            project_id: projectId,
            section_number: String(currentDrawingIndex + 1)
          }])
          .select()
          .single();
  
        if (listError) throw listError;
        savedList = newList;
      }
  
      const cuttingItems = previewData.map(item => ({
        cutting_list_id: savedList.id,
        serial_no: item.serial_no,
        part_name: item.part_name,
        width: item.width,
        height: item.height,
        quantity: item.quantity,
        thickness: item.thickness,
        additional: item.additional
      }));
  
      const { error: itemsError } = await supabase
        .from('cutting_items')
        .insert(cuttingItems);
  
      if (itemsError) throw itemsError;
  
      setResults(prev => [...prev, savedList]);
      setShowPreview(false);
      setPreviewData(null);
  
      if (currentDrawingIndex < drawings.length - 1) {
        setCurrentDrawingIndex(prev => prev + 1);
      } else {
        await supabase
          .from('projects')
          .update({ status: 'completed' })
          .eq('id', projectId);
        navigate(`/results/${projectId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save data');
    } finally {
      setAnalyzing(false);
    }
  };

  const exportToPDF = () => {
    if (!previewData || !project) return;
    
    const doc = new jsPDF();
    let yPos = 20;
  
    // Add company header
    doc.setFontSize(20);
    doc.setTextColor(88, 80, 236); // indigo color
    doc.text('Cutting List Manager', 20, yPos);
    yPos += 15;
  
    // Add project details
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Project: ${project.name}`, 20, yPos);
    yPos += 10;
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, yPos);
    yPos += 10;
    doc.text(`Drawing Section: ${currentDrawingIndex + 1} of ${drawings.length}`, 20, yPos);
    yPos += 20;
  
    // Add table headers with styling
    const headers = ['S.No', 'Part Name', 'Width (mm)', 'Height (mm)', 'Qty', 'Thickness (mm)', 'Additional'];
    const columnWidths = [25, 60, 30, 30, 20, 35, 40];
    let startX = 20;
  
    // Draw table header background
    doc.setFillColor(243, 244, 246);
    doc.rect(startX, yPos - 5, doc.internal.pageSize.width - 40, 10, 'F');
  
    // Add headers
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    headers.forEach((header, index) => {
      doc.text(header, startX, yPos);
      startX += columnWidths[index];
    });
    yPos += 15;
  
    // Add table content with alternating colors
    doc.setFont('helvetica', 'normal');
    previewData.forEach((item: any, index: number) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
  
      // Add alternating row background
      if (index % 2 === 0) {
        doc.setFillColor(249, 250, 251);
        doc.rect(20, yPos - 5, doc.internal.pageSize.width - 40, 8, 'F');
      }
  
      startX = 20;
      doc.text(String(item.serial_no), startX, yPos);
      startX += columnWidths[0];
      
      doc.text(String(item.part_name), startX, yPos);
      startX += columnWidths[1];
      
      doc.text(String(item.width), startX, yPos);
      startX += columnWidths[2];
      
      doc.text(String(item.height), startX, yPos);
      startX += columnWidths[3];
      
      doc.text(String(item.quantity), startX, yPos);
      startX += columnWidths[4];
      
      doc.text(String(item.thickness), startX, yPos);
      startX += columnWidths[5];
      
      if (item.additional) {
        doc.text(String(item.additional), startX, yPos);
      }
      
      yPos += 8;
    });
  
    // Add summary section
    yPos += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('Summary:', 20, yPos);
    yPos += 10;
    doc.setFont('helvetica', 'normal');
    doc.text(`Total Parts: ${previewData.length}`, 20, yPos);
    yPos += 8;
  
    // Add footer
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text(
      `Generated by Cutting List Manager on ${new Date().toLocaleString()}`,
      20,
      doc.internal.pageSize.height - 10
    );
  
    // Save the PDF
    doc.save(`${project.name}-cutting-list-section-${currentDrawingIndex + 1}.pdf`);
  };
  
  const exportToExcel = () => {
    if (!previewData) return;
  
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(previewData.map(item => ({
      'Serial No': item.serial_no,
      'Part Name': item.part_name,
      'Width (mm)': item.width,
      'Height (mm)': item.height,
      'Quantity': item.quantity,
      'Thickness': item.thickness,
      'Additional Info': item.additional
    })));
  
    // Adjust column widths
    const columnWidths = [
      { wch: 8 },  // Serial No
      { wch: 30 }, // Part Name
      { wch: 10 }, // Width
      { wch: 10 }, // Height
      { wch: 8 },  // Quantity
      { wch: 10 }, // Thickness
      { wch: 20 }  // Additional Info
    ];
    worksheet['!cols'] = columnWidths;
  
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Cutting List');
    XLSX.writeFile(workbook, `${project?.name || 'cutting-list'}-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleSave = () => {
    setShowConfirmation(true);
  };

  if (!project || drawings.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-center">
          <Loader size="large" />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                {project.name}
              </h1>
              <p className="text-gray-600 mt-2">Drawing Analysis</p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={exportToPDF}
                className="inline-flex items-center px-4 py-2 border-2 border-indigo-200 rounded-lg text-sm font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-all duration-200"
              >
                <FileImage className="h-5 w-5 mr-2" />
                Export PDF
              </button>
             
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-600">
              {error}
            </div>
          )}

          <div className="space-y-8">
            <div className="bg-gray-50 rounded-xl p-6">
              <h2 className="text-xl font-semibold mb-4">
                Analyzing Drawing {currentDrawingIndex + 1} of {drawings.length}
              </h2>
              <img
                src={drawings[currentDrawingIndex].url}
                alt={`Drawing ${currentDrawingIndex + 1}`}
                className="w-full h-auto rounded-xl shadow-md transition-transform hover:scale-[1.02]"
              />
            </div>

            <button
              onClick={analyzeCurrentDrawing}
              disabled={analyzing}
              className="w-full flex justify-center py-3 px-4 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <Loader size="small" />
                  <span className="ml-2">Analyzing Drawing...</span>
                </>
              ) : (
                'Analyze Drawing'
              )}
            </button>
          </div>
        </div>
      </div> */}

      {showPreview && previewData && (
        <div className="mt-8 bg-white p-8 rounded-xl shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold">{project.name}</h3>
            <div className="flex space-x-3">
            <button
                onClick={exportToExcel}
                className="inline-flex items-center px-4 py-2 border-2 border-purple-200 rounded-lg text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 transition-all duration-200"
              >
                <FileSpreadsheet className="h-5 w-5 mr-2" />
                Export Excel
              </button>
              <span className={`px-4 py-2 rounded-lg text-sm font-medium ${
                isEditing 
                ? 'bg-yellow-100 text-yellow-800 border border-yellow-200' 
                : 'bg-green-100 text-green-800 border border-green-200'
              }`}>
                {isEditing ? 'Editing Mode' : 'View Mode'}
              </span>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 hover:bg-gray-50 transition-colors duration-200 flex items-center"
              >
                {isEditing ? (
                  <>
                    <svg className="w-4 h-4 mr-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    Switch to View Mode
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    Switch to Edit Mode
                  </>
                )}
              </button>
            </div>
          </div>
          
          <div className="space-y-8">
            {previewData.map((table: any) => (
              <div key={table.tableIndex} className="overflow-x-auto rounded-xl border border-gray-200">
                <h3 className="px-6 py-4 text-lg font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                  Box #{table.tableIndex} Cutting List
                </h3>
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {['S NO', 'Part Name', 'Width', 'Height', 'Quantity', 'Thickness', 'Additional'].map((header) => (
                        <th key={header} className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200"
                         onDragOver={(e) => e.preventDefault()}
                         onDrop={(e) => {
                           e.preventDefault();
                           const dragIndex = Number(e.dataTransfer.getData('text/plain'));
                           const dropIndex = Number(e.target.closest('tr')?.dataset.index);
                           if (!isNaN(dragIndex) && !isNaN(dropIndex)) {
                             const newTableData = [...table.items];
                             const [removed] = newTableData.splice(dragIndex, 1);
                             newTableData.splice(dropIndex, 0, removed);
                             const updatedPreviewData = previewData.map(t => 
                               t.tableIndex === table.tableIndex ? { ...t, items: newTableData } : t
                             );
                             setPreviewData(updatedPreviewData);
                           }
                         }}>
                    {table.items.map((item: any, index: number) => (
                      <tr key={`${table.tableIndex}-${index}`} 
                          data-index={index}
                          draggable={true}
                          onDragStart={(e) => e.dataTransfer.setData('text/plain', String(index))}
                          className={`${isEditing ? 'bg-blue-50/30' : ''} cursor-move hover:bg-gray-50 transition-colors duration-200`}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.serial_no}
                        </td>
                        {['part_name', 'width', 'height', 'quantity', 'thickness', 'additional'].map((field) => (
                          <td key={field} className="px-6 py-4 whitespace-nowrap text-sm">
                            {isEditing ? (
                              <input
                                type={['width', 'height', 'quantity'].includes(field) ? 'number' : 'text'}
                                value={item[field]}
                                onChange={(e) => {
                                  const value = ['width', 'height', 'quantity'].includes(field) 
                                    ? parseInt(e.target.value) 
                                    : e.target.value;
                                  const updatedItems = table.items.map((i: any, idx: number) =>
                                    idx === index ? { ...i, [field]: value } : i
                                  );
                                  const updatedPreviewData = previewData.map(t =>
                                    t.tableIndex === table.tableIndex ? { ...t, items: updatedItems } : t
                                  );
                                  setPreviewData(updatedPreviewData);
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                              />
                            ) : (
                              <span className="text-gray-900">{item[field]}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end space-x-4">
            <button
              onClick={() => setShowPreview(false)}
              className="px-6 py-2 border-2 border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Save Changes
            </button>
          </div>
        </div>
      )}
      
      {showConfirmation && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium mb-4">Confirm Changes</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to save these changes to the database? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowConfirmation(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowConfirmation(false);
                  saveToDatabase();
                }}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Confirm Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};