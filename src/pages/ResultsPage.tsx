import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Loader } from '../components/Loader';
import { CuttingListTable } from '../components/CuttingListTable';
import { Download, FileSpreadsheet, FileImage } from 'lucide-react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { Project, CuttingList } from '../types';

export const ResultsPage: React.FC = () => {
  const { projectId, drawingId } = useParams<{ projectId: string, drawingId:string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [cuttingLists, setCuttingLists] = useState<CuttingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadResults();
  }, [projectId]);

  const loadResults = async () => {
    try {
      if (!projectId) return;

      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (projectError) throw projectError;

      const { data: listsData, error: listsError } = await supabase
        .from('cutting_lists')
        .select(`
          id,
          section_number,
          created_at,
          items (*)
        `)
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (listsError) throw listsError;

      setProject(projectData);
      setCuttingLists(listsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    let yPos = 20;

    if (project) {
      doc.setFontSize(18);
      doc.text(project.name, 20, yPos);
      yPos += 15;
    }

    cuttingLists.forEach((list, index) => {
      doc.setFontSize(16);
      doc.text(`Cutting List #${list.section_number}`, 20, yPos);
      yPos += 10;

      doc.setFontSize(12);
      list.items.forEach(item => {
        const text = `${item.partName} - ${item.width}x${item.height} - Qty: ${item.quantity}`;
        doc.text(text, 20, yPos);
        yPos += 7;

        if (yPos > 280) {
          doc.addPage();
          yPos = 20;
        }
      });

      yPos += 10;
    });

    doc.save(`${project?.name || 'cutting-lists'}.pdf`);
  };

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();
    
    cuttingLists.forEach((list) => {
      const ws = XLSX.utils.json_to_sheet(list.items);
      XLSX.utils.book_append_sheet(wb, ws, `List ${list.section_number}`);
    });

    XLSX.writeFile(wb, `${project?.name || 'cutting-lists'}.xlsx`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold">{project?.name}</h1>
          <div className="flex space-x-4">
            <button
              onClick={exportToPDF}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <FileImage className="h-5 w-5 mr-2" />
              Export PDF
            </button>
            <button
              onClick={exportToExcel}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <FileSpreadsheet className="h-5 w-5 mr-2" />
              Export Excel
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-600">
            {error}
          </div>
        )}

        <div className="space-y-8">
          {cuttingLists.map((list) => (
            <CuttingListTable key={list.id} list={list} />
          ))}
        </div>
      </div>
    </div>
  );
};