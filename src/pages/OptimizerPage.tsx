import React, { useState, useCallback, useMemo, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Loader } from '../components/Loader';
import { FileUp, XCircle } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface PanelData {
  s_no: number;
  plywood_thk: string;
  description: string;
  height_grains_front: number;
  width: number;
  qty: number;
  edge_band: string;
  remarks: string;
}

interface LayoutPanel {
  dimensions: string;
  name: string;
  qty: number;
  color: string;
}

interface CutSummary {
  lengthOfCuts: number;
  numberOfCuts: number;
}

interface VisualPiece {
  x: number;
  y: number;
  width: number;
  height: number;
  name: string;
  color: string;
  labelRotation?: number; // degrees
}

interface Sheet {
  stockWidth: number;
  stockHeight: number;
  pieces: VisualPiece[];
}

interface PlywoodSummary {
  totalRequiredArea: number;
  sheetDimensions: string;
  sheetsNeededMin: number;
  sheetsNeededEstimated: number;
  wasteFactor: number;
}

interface OptimizationResult {
  layoutId: string;
  repetition: string;
  stockDimensions: string;
  panels: LayoutPanel[];
  cutSummary: CutSummary;
  visualLayoutSheets: Sheet[];
  plywoodSummary: PlywoodSummary;
  filteredPlywoodThk: string; // New field to store the applied filter
  stockThickness: number | null; // Added: To store the thickness of the stock board
}

export const OptimizerPage: React.FC = () => {
  const [excelData, setExcelData] = useState<PanelData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [optimizationResult, setOptimizationResult] =
    useState<OptimizationResult | null>(null);
  const [currentSheetIndex, setCurrentSheetIndex] = useState(0);
  const [showLargeViewModal, setShowLargeViewModal] = useState(false);
  const [selectedPlywoodThk, setSelectedPlywoodThk] = useState<string>('All');

  const visualLayoutRef = useRef<HTMLDivElement>(null); // New ref for the visual layout div

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) {
      setError('Please upload a valid Excel file (.xlsx, .xls).');
      return;
    }
    const file = acceptedFiles[0];
    setFileName(file.name);
    setLoading(true);
    setError(null);
    setExcelData([]);
    setOptimizationResult(null);
    setCurrentSheetIndex(0);
    setSelectedPlywoodThk('All');

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet);

        // adapt filtering to your excel shape. This matches the example earlier.
        const parsedData: PanelData[] = json
          .filter((row) => row['__EMPTY'] && row['__EMPTY_1'] && row['__EMPTY_2'])
          .map((row, index) => ({
            s_no: index + 1,
            plywood_thk: row['__EMPTY'] || '',
            description: row['__EMPTY_1'] || '',
            height_grains_front: Number(row['__EMPTY_2']) || 0,
            width: Number(row['__EMPTY_3']) || 0,
            qty: Number(row['__EMPTY_4']) || 0,
            edge_band: row['__EMPTY_7'] || '',
            remarks: row['__EMPTY_8'] || '',
          }));

        setExcelData(parsedData);
      } catch (err: any) {
        setError('Error parsing Excel file: ' + err.message);
        setExcelData([]);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
        '.xlsx',
      ],
      'application/vnd.ms-excel': ['.xls'],
    },
    multiple: false,
  });

  const handleClearFile = () => {
    setExcelData([]);
    setFileName(null);
    setError(null);
    setLoading(false);
    setOptimizationResult(null);
    setCurrentSheetIndex(0);
    setShowLargeViewModal(false);
    setSelectedPlywoodThk('All');
  };

  const handlePrevSheet = () => {
    setCurrentSheetIndex((prevIndex) => Math.max(0, prevIndex - 1));
  };

  const handleNextSheet = () => {
    if (optimizationResult) {
      setCurrentSheetIndex((prevIndex) =>
        Math.min(optimizationResult.visualLayoutSheets.length - 1, prevIndex + 1)
      );
    }
  };

  const handleOpenLargeView = () => setShowLargeViewModal(true);
  const handleCloseLargeView = () => setShowLargeViewModal(false);

  const handleExportCurrentSheetPdf = async () => {
    if (visualLayoutRef.current) {
      setLoading(true); // Indicate loading during PDF generation
      setError(null);
      try {
        // Temporarily adjust styles for better PDF rendering if needed
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden'; // Prevent scrollbars from appearing in screenshot

        const canvas = await html2canvas(visualLayoutRef.current, {
          scale: 2, // Increase scale for better resolution in PDF
          useCORS: true, // Important if images are loaded from external sources
          logging: false, // Disable logging for cleaner console
        });

        document.body.style.overflow = originalOverflow; // Restore original overflow

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4'); // Portrait, millimeters, A4 size

        const imgWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;

        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        pdf.save(`Plywood_Sheet_${currentSheetIndex + 1}_Layout.pdf`);
      } catch (err) {
        console.error("Error exporting PDF:", err);
        setError("Failed to export PDF. Please try again.");
      } finally {
        setLoading(false); // End loading
      }
    } else {
      setError("No visual layout to export.");
    }
  };

  const handleExportAllSheetsPdf = async () => {
    if (!optimizationResult || optimizationResult.visualLayoutSheets.length === 0) {
      setError("No optimization results to export.");
      return;
    }

    setLoading(true);
    setError(null);
    const originalSheetIndex = currentSheetIndex; // Store current index to restore later

    let originalOverflow = ''; // Declare outside try block

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;

      // Temporarily hide overflow for consistent screenshotting
      originalOverflow = document.body.style.overflow; // Assign value inside try
      document.body.style.overflow = 'hidden';

      for (let i = 0; i < optimizationResult.visualLayoutSheets.length; i++) {
        setCurrentSheetIndex(i); // Update state to render the correct sheet
        // Wait for the component to re-render with the new sheet
        await new Promise(resolve => setTimeout(resolve, 50)); // Small delay to allow DOM update

        if (visualLayoutRef.current) {
          const canvas = await html2canvas(visualLayoutRef.current, {
            scale: 1.5, // Reduced scale for all sheets export to mitigate RangeError
            useCORS: true,
            logging: false,
          });

          const imgData = canvas.toDataURL('image/png');
          const imgHeight = (canvas.height * imgWidth) / canvas.width;

          if (i > 0) {
            pdf.addPage(); // Add new page for each subsequent sheet
          }
          pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        }
      }
      pdf.save(`All_Plywood_Sheets_Layout.pdf`);
    } catch (err) {
      console.error("Error exporting all sheets to PDF:", err);
      setError("Failed to export all sheets to PDF. Please try again.");
    } finally {
      // Ensure originalOverflow is defined before trying to restore
      if (originalOverflow) {
        document.body.style.overflow = originalOverflow; // Restore original overflow
      }
      setCurrentSheetIndex(originalSheetIndex); // Restore original sheet index
      setLoading(false);
    }
  };

  const uniquePlywoodThks = useMemo(() => {
    const thks = new Set<string>();
    excelData.forEach(panel => {
      if (panel.plywood_thk) {
        thks.add(panel.plywood_thk);
      }
    });
    return ['All', ...Array.from(thks).sort()];
  }, [excelData]);

  const handleRunOptimizer = () => {
    if (excelData.length === 0) {
      setError('Please import an Excel file first.');
      return;
    }
    setLoading(true);
    setError(null);

    // Filter excelData based on selectedPlywoodThk
    const dataToOptimize = selectedPlywoodThk === 'All'
      ? excelData
      : excelData.filter(panel => panel.plywood_thk === selectedPlywoodThk);

    if (dataToOptimize.length === 0) {
      setError(`No panels found for selected plywood thickness: "${selectedPlywoodThk}". Please adjust your filter or import new data.`);
      setLoading(false);
      return;
    }

    // IMPORTANT: standard plywood (user expectation) is 1200 x 2400 (W x H)
    // Updated to match the example image's sheet size: 2440 x 1220
    const SHEET_WIDTH = 2440;   // mm (width)
    const SHEET_HEIGHT = 1220;  // mm (height)
    const SHEET_AREA = SHEET_WIDTH * SHEET_HEIGHT;
    const SHEET_DIMENSIONS_STR = `${SHEET_WIDTH} x ${SHEET_HEIGHT} mm`;
    const WASTE_FACTOR = 0.1;

    let currentStockThickness: number | null = null;
    if (selectedPlywoodThk !== 'All') {
      // Attempt to parse the thickness from the string (e.g., "18mm" -> 18)
      const match = selectedPlywoodThk.match(/(\d+(\.\d+)?)/);
      if (match && match[1]) {
        currentStockThickness = parseFloat(match[1]);
      }
    }
    if (currentStockThickness === null) {
      currentStockThickness = 18.0;
    }
    let totalRequiredArea = 0;
    const sheets: Sheet[] = [];

    // first sheet
    let currentSheet: Sheet = {
      stockWidth: SHEET_WIDTH,
      stockHeight: SHEET_HEIGHT,
      pieces: [],
    };
    sheets.push(currentSheet);

    // placement cursors for current sheet
    let currentX = 0;
    let currentY = 0;
    let rowHeight = 0;

    // Helper to start a new sheet and reset cursors
    const startNewSheet = () => {
      currentSheet = { stockWidth: SHEET_WIDTH, stockHeight: SHEET_HEIGHT, pieces: [] };
      sheets.push(currentSheet);
      currentX = 0;
      currentY = 0;
      rowHeight = 0;
    };

    // For each panel in dataToOptimize, place qty copies
    for (const panel of dataToOptimize) {
      const rawW = Number(panel.width);
      const rawH = Number(panel.height_grains_front);
      const qty = Number(panel.qty) || 0;

      if (isNaN(rawW) || isNaN(rawH) || isNaN(qty)) continue;
      if (rawW <= 0 || rawH <= 0 || qty <= 0) continue;

      totalRequiredArea += rawW * rawH * qty;

      for (let k = 0; k < qty; k++) {
        // We attempt to place this piece; we will try both orientations:
        // 0 => (w=rawW, h=rawH) ; 1 => rotated (w=rawH, h=rawW)
        let placed = false;
        let triedRotation = false;

        // try placing; loop to handle wrapping to next row or new sheet
        while (!placed) {
          // Try without rotation first
          const attemptOrientations = triedRotation ? [1, 0] : [0, 1]; // prefer no-rotation, then rotate
          let anyFitThisLoop = false;

          for (const orient of attemptOrientations) {
            const w = orient === 0 ? rawW : rawH;
            const h = orient === 0 ? rawH : rawW;

            // If piece is bigger than sheet in both dims even when rotated, we cannot place it at all
            if ((w > SHEET_WIDTH && h > SHEET_WIDTH) || (h > SHEET_HEIGHT && w > SHEET_HEIGHT)) {
              // can't place (too big in both orientations) — skip and avoid infinite loop
              placed = true; // mark as placed (but actually skipped)
              console.warn(`Piece too large for a single sheet: ${panel.description} ${rawW}x${rawH}`);
              break;
            }

            // If it fits in current position (row) and within sheet height
            if (currentX + w <= SHEET_WIDTH && currentY + h <= SHEET_HEIGHT) {
              // place it
              currentSheet.pieces.push({
                x: currentX,
                y: currentY,
                width: w,
                height: h,
                name: panel.description,
                color: 'bg-orange-300',
                labelRotation: orient === 1 ? 90 : 0,
              });
              // update cursors
              currentX += w;
              rowHeight = Math.max(rowHeight, h);
              placed = true;
              anyFitThisLoop = true;
              break;
            }
          } // end for orientations

          if (placed) break;

          // If didn't place, try to wrap to next row (if we aren't already at start of row)
          if (currentX > 0) {
            currentX = 0;
            currentY += rowHeight;
            rowHeight = 0;
            // if after moving to next row we exceed sheet height, need a new sheet
            if (currentY >= SHEET_HEIGHT) {
              startNewSheet();
            }
            // loop to retry placement on the new row
            continue;
          }

          // We are at start of row (currentX=0), still didn't place => probably piece height exceeds remaining vertical space
          // So start a new sheet
          if (currentY + Math.min(rawH, rawW) > SHEET_HEIGHT) {
            startNewSheet();
            continue;
          }

          // Safety guard to avoid infinite loop: try rotation once then break
          if (!triedRotation) {
            triedRotation = true;
            continue;
          } else {
            // fallback: start new sheet to try placing
            startNewSheet();
          }
        } // end while placed
      } // end qty loop
    } // end panels loop

    const sheetsNeededMin = Math.ceil(totalRequiredArea / SHEET_AREA);
    const sheetsNeededEstimated = Math.ceil(
      (totalRequiredArea * (1 + WASTE_FACTOR)) / SHEET_AREA,
    );

    const result: OptimizationResult = {
      layoutId: 'A',
      repetition: '1x',
      stockDimensions: `${SHEET_WIDTH} x ${SHEET_HEIGHT} mm / ↔`, // Updated to reflect new dimensions
      panels: dataToOptimize.map((panel) => ({
        dimensions: `${panel.height_grains_front} x ${panel.width}`,
        name: panel.description,
        qty: panel.qty,
        color: 'bg-orange-200',
      })),
      cutSummary: { lengthOfCuts: 0, numberOfCuts: 0 },
      visualLayoutSheets: sheets,
      plywoodSummary: {
        totalRequiredArea,
        sheetDimensions: SHEET_DIMENSIONS_STR,
        sheetsNeededMin,
        sheetsNeededEstimated,
        wasteFactor: WASTE_FACTOR,
      },
      filteredPlywoodThk: selectedPlywoodThk, // Store the selected filter
      stockThickness: currentStockThickness, // Set the determined stock thickness
    };
    // simulate small delay then set result
    setTimeout(() => {
      setOptimizationResult(result);
      setLoading(false);
      setCurrentSheetIndex(0); // Reset to first sheet when new results arrive
    }, 300);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto bg-gray-100 min-h-screen">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Cutting Optimizer</h1>

      <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
        <h2 className="text-2xl font-semibold mb-6 text-gray-700">Import Data</h2>
        <div
          {...getRootProps()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-indigo-500 transition-colors duration-200 relative"
        >
          <input {...getInputProps()} />
          {loading && !optimizationResult ? (
            <div className="flex justify-center items-center">
              <Loader size="small" />
              <span className="ml-2 text-gray-600">Parsing file...</span>
            </div>
          ) : (
            <>
              <FileUp className="mx-auto h-12 w-12 text-gray-400" />
              {isDragActive ? (
                <p className="mt-2 text-lg text-indigo-600">Drop the Excel file here...</p>
              ) : (
                <p className="mt-2 text-lg text-gray-600">Drag 'n' drop an Excel file here, or click to select one</p>
              )}
              <p className="text-sm text-gray-500">(Only .xlsx and .xls files are supported)</p>
            </>
          )}
          {fileName && (
            <div className="mt-4 flex items-center justify-center text-green-600 font-medium">
              <span>File selected: {fileName}</span>
              <button onClick={handleClearFile} className="ml-2 text-gray-500 hover:text-gray-700">
                <XCircle size={20} />
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">{error}</div>
        )}

        {/* New: Plywood Thickness Filter */}
        {excelData.length > 0 && (
          <div className="mt-6 flex items-center gap-4">
            <label htmlFor="plywoodThkFilter" className="text-gray-700 font-medium">Filter by Plywood Thickness:</label>
            <select
              id="plywoodThkFilter"
              value={selectedPlywoodThk}
              onChange={(e) => setSelectedPlywoodThk(e.target.value)}
              className="p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
            >
              {uniquePlywoodThks.map((thk) => (
                <option key={thk} value={thk}>
                  {thk === 'All' ? 'All Thicknesses' : thk}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleRunOptimizer}
            disabled={excelData.length === 0 || loading}
            className="px-6 py-3 rounded-lg text-white bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
          >
            Run Optimizer
          </button>
        </div>
      </div>

      {optimizationResult && (
        <div className="bg-white p-6 rounded-xl shadow-lg">
          {/* Top Header for Layout ID, Repetition, Stock Dimensions */}
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
            <div className="flex items-center space-x-8">
              <div>
                <span className="text-sm font-medium text-gray-500">Layout ID</span>
                <p className="text-xl font-bold text-gray-800">{optimizationResult.layoutId}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Repetition</span>
                <p className="text-xl font-bold text-gray-800">{optimizationResult.repetition}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Stock dimensions / Grain direction</span>
                <p className="text-xl font-bold text-gray-800">{optimizationResult.stockDimensions}</p>
              </div>
            </div>
          </div>



          {/* Visual Layout Section with Navigation */}
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 bg-gray-50 p-4 rounded-lg border border-gray-200 overflow-auto">
              <h2 className="text-xl font-semibold mb-4 text-gray-700">Visual Layout</h2>

              {optimizationResult.visualLayoutSheets.length > 0 ? (
                <>
                  {/* Sheet Navigation Controls and Filter Display */}
                  <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-2">
                    <button
                      onClick={handlePrevSheet}
                      disabled={currentSheetIndex === 0}
                      className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 hover:bg-blue-600 transition-colors"
                    >
                      Previous Sheet
                    </button>
                    <span className="text-lg font-semibold text-gray-700">
                      Sheet {currentSheetIndex + 1} of {optimizationResult.visualLayoutSheets.length}
                    </span>
                    <button
                      onClick={handleNextSheet}
                      disabled={currentSheetIndex === optimizationResult.visualLayoutSheets.length - 1}
                      className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50 hover:bg-blue-600 transition-colors"
                    >
                      Next Sheet
                    </button>
                    {/* Display applied Plywood Thickness Filter in Visual Layout section */}
                    <div className="text-sm text-gray-600 mt-2 sm:mt-0 sm:ml-4">
                      <span className="font-medium">Plywood THK:</span>{' '}
                      {optimizationResult.filteredPlywoodThk === 'All' ? 'All' : optimizationResult.filteredPlywoodThk}
                    </div>
                  </div>

                  {/* New: Plywood Details Section */}
                  <div ref={visualLayoutRef}>
                    {/* New: Plywood Details Section */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6 text-sm text-gray-700">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div>
                          <p><span className="font-medium">Board:</span> {optimizationResult.filteredPlywoodThk === 'All' ? 'All Plywoods' : `Plywood ${optimizationResult.filteredPlywoodThk}`}</p>
                          <p><span className="font-medium">Material:</span> {optimizationResult.filteredPlywoodThk === 'All' ? 'Various Plywoods' : `Plywood ${optimizationResult.filteredPlywoodThk}`}</p>
                          <p><span className="font-medium">Type:</span> Stock board</p>
                          <p><span className="font-medium">Parts produced:</span> {optimizationResult.panels.reduce((sum, panel) => sum + panel.qty, 0)}</p>
                        </div>
                        <div>
                          <p><span className="font-medium">Waste:</span> {(optimizationResult.plywoodSummary.wasteFactor * 100).toFixed(2)}%</p>
                        </div>
                        <div>
                          <p><span className="font-medium">Size:</span> {optimizationResult.plywoodSummary.sheetDimensions.replace(' mm', '')} x {optimizationResult.stockThickness?.toFixed(1) || 'N/A'}</p>
                          <p><span className="font-medium">Boards:</span> {optimizationResult.visualLayoutSheets.length}</p>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
                        <p><span className="font-medium">Saw blade thickness:</span> 4.8 <span className="font-medium">Book height</span> 1 <span className="font-medium">Cycles</span> 1</p>
                        <p><span className="font-medium">Rear rip trim (inc blade):</span> 10.0 <span className="font-medium">Rear crosscut trim (inc blade):</span> 10.0 <span className="font-medium">Retrim (inc blade):</span> 5.0</p>
                      </div>
                    </div>
                    {/* Current Sheet Visual */}
                    {(() => {
                      const sheet = optimizationResult.visualLayoutSheets[currentSheetIndex];
                      const displayWidth = 900; // px
                      const displayHeight = Math.round((displayWidth * sheet.stockHeight) / sheet.stockWidth);
                      const scaleX = displayWidth / sheet.stockWidth;
                      const scaleY = displayHeight / sheet.stockHeight;

                      // Calculate trims and edge values dynamically
                      // Top trim: distance from top edge to first piece (y=0)
                      const topTrim = sheet.pieces.length > 0 ? sheet.pieces.reduce((min, p) => Math.min(min, p.y), sheet.stockHeight) : 0;
                      // Bottom trim: distance from bottom edge to lowest piece
                      const bottomTrim = sheet.pieces.length > 0 ? sheet.stockHeight - sheet.pieces.reduce((max, p) => Math.max(max, p.y + p.height), 0) : 0;
                      // Left trim: distance from left edge to first piece (x=0)
                      const leftTrim = sheet.pieces.length > 0 ? sheet.pieces.reduce((min, p) => Math.min(min, p.x), sheet.stockWidth) : 0;
                      // Right trim: distance from right edge to rightmost piece
                      const rightTrim = sheet.pieces.length > 0 ? sheet.stockWidth - sheet.pieces.reduce((max, p) => Math.max(max, p.x + p.width), 0) : 0;

                      // Top edge values (widths of pieces in first row)
                      const topEdgePieces = sheet.pieces.filter(p => p.y === 0);
                      // Bottom edge values (widths of pieces in last row)
                      const maxY = sheet.pieces.reduce((max, p) => Math.max(max, p.y), 0);
                      const bottomEdgePieces = sheet.pieces.filter(p => p.y === maxY);

                      // Left edge values (heights of pieces in first column)
                      const leftEdgePieces = sheet.pieces.filter(p => p.x === 0);
                      // Right edge values (heights of pieces in last column)
                      const maxX = sheet.pieces.reduce((max, p) => Math.max(max, p.x), 0);
                      const rightEdgePieces = sheet.pieces.filter(p => p.x === maxX);

                      const sheetWidthLabel = sheet.stockWidth;
                      const sheetHeightLabel = sheet.stockHeight;
                      const containerPadding = 60;

                      return (
                        <div className="mb-8">
                          <h3 className="font-bold mb-2 text-gray-700">Plywood Sheet {currentSheetIndex + 1}</h3>
                          <div
                            // Removed ref from here, it's now on the parent div
                            className="relative border border-gray-300 bg-white shadow-md"
                            style={{
                              width: displayWidth + containerPadding * 2,
                              height: displayHeight + containerPadding * 2,
                              margin: '0 auto',
                            }}
                          >
                            {/* Top dimension label */}
                            {/* <div
                            style={{
                              position: 'absolute',
                              left: containerPadding,
                              top: 10,
                              width: displayWidth,
                              textAlign: 'center',
                              fontWeight: 'bold',
                              fontSize: '1.2rem',
                              zIndex: 10,
                              pointerEvents: 'none',
                            }}
                          >
                            {sheetWidthLabel}
                          </div> */}
                            {/* Top left trim */}
                            <div
                              style={{
                                position: 'absolute',
                                left: 10,
                                top: 10,
                                fontSize: '0.8rem',
                                fontWeight: 'bold',
                                color: 'black',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {topTrim.toFixed(1)}
                            </div>
                            {/* Top right trim */}
                            <div
                              style={{
                                position: 'absolute',
                                left: displayWidth + containerPadding + 10,
                                top: 10,
                                fontSize: '0.8rem',
                                fontWeight: 'bold',
                                color: 'black',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {topTrim.toFixed(1)}
                            </div>
                            {/* Top edge piece widths */}
                            {topEdgePieces.map((p, i) => (
                              <div
                                key={i}
                                style={{
                                  position: 'absolute',
                                  left: containerPadding + p.x * scaleX,
                                  top: containerPadding - 20,
                                  width: p.width * scaleX,
                                  textAlign: 'center',
                                  fontWeight: 'bold',
                                  fontSize: '0.8rem',
                                  color: 'black',
                                  zIndex: 10,
                                  pointerEvents: 'none',
                                }}
                              >
                                {p.width}
                              </div>
                            ))}
                            {/* Left vertical trim */}
                            <div
                              style={{
                                position: 'absolute',
                                left: 10,
                                top: containerPadding,
                                height: displayHeight,
                                writingMode: 'vertical-rl',
                                textAlign: 'center',
                                fontWeight: 'bold',
                                fontSize: '1rem',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {leftTrim.toFixed(1)}
                            </div>
                            {/* Left edge piece heights */}
                            {/* {leftEdgePieces.map((p, i) => (
                            <div
                              key={i}
                              style={{
                                position: 'absolute',
                                left: containerPadding + 10,
                                top: containerPadding + p.y * scaleY,
                                height: p.height * scaleY,
                                writingMode: 'vertical-rl',
                                textAlign: 'center',
                                fontWeight: 'bold',
                                fontSize: '0.7rem',
                                color: 'black',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {p.height}
                            </div>
                          ))} */}
                            {/* Right vertical trim */}
                            <div
                              style={{
                                position: 'absolute',
                                left: displayWidth + containerPadding + 30,
                                top: containerPadding,
                                height: displayHeight,
                                writingMode: 'vertical-rl',
                                textAlign: 'center',
                                fontWeight: 'bold',
                                fontSize: '1rem',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {rightTrim.toFixed(1)}
                            </div>
                            {/* Right edge piece heights */}
                            {rightEdgePieces.map((p, i) => (
                              <div
                                key={i}
                                style={{
                                  position: 'absolute',
                                  left: displayWidth + 5 + containerPadding,
                                  top: containerPadding + p.y * scaleY,
                                  height: p.height * scaleY,
                                  writingMode: 'vertical-rl',
                                  textAlign: 'center',
                                  fontWeight: 'bold',
                                  fontSize: '0.7rem',
                                  color: 'black',
                                  zIndex: 10,
                                  pointerEvents: 'none',
                                }}
                              >
                                {p.height}
                              </div>
                            ))}
                            {/* Bottom dimension label */}
                            {/* <div
                            style={{
                              position: 'absolute',
                              left: containerPadding,
                              top: displayHeight + containerPadding + 10,
                              width: displayWidth,
                              textAlign: 'center',
                              fontWeight: 'bold',
                              fontSize: '1.2rem',
                              zIndex: 10,
                              pointerEvents: 'none',
                            }}
                          >
                            {sheetHeightLabel}
                          </div> */}
                            {/* Bottom left trim */}
                            <div
                              style={{
                                position: 'absolute',
                                left: 10,
                                top: displayHeight + containerPadding + 10,
                                fontSize: '0.8rem',
                                fontWeight: 'bold',
                                color: 'black',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {bottomTrim.toFixed(1)}
                            </div>
                            {/* Bottom right trim */}
                            <div
                              style={{
                                position: 'absolute',
                                left: displayWidth + containerPadding + 10,
                                top: displayHeight + containerPadding + 10,
                                fontSize: '0.8rem',
                                fontWeight: 'bold',
                                color: 'black',
                                zIndex: 10,
                                pointerEvents: 'none',
                              }}
                            >
                              {bottomTrim.toFixed(1)}
                            </div>
                            {/* Bottom edge piece widths */}
                            {bottomEdgePieces.map((p, i) => (
                              <div
                                key={i}
                                style={{
                                  position: 'absolute',
                                  left: containerPadding + p.x * scaleX,
                                  top: displayHeight + containerPadding + 5,
                                  width: p.width * scaleX,
                                  textAlign: 'center',
                                  fontWeight: 'bold',
                                  fontSize: '0.8rem',
                                  color: 'black',
                                  zIndex: 10,
                                  pointerEvents: 'none',
                                }}
                              >
                                {p.width}
                              </div>
                            ))}
                            {/* Main sheet area */}
                            <div
                              className="relative border-2 border-gray-400 bg-white mx-auto"
                              style={{
                                width: `${displayWidth}px`,
                                height: `${displayHeight}px`,
                                position: 'absolute',
                                left: containerPadding,
                                top: containerPadding,
                                zIndex: 1,
                              }}
                            >
                              {sheet.pieces.map((piece, index) => (
                                <div
                                  key={index}
                                  className={`absolute ${piece.color} border border-gray-400 flex items-center justify-center font-bold overflow-hidden`}
                                  style={{
                                    left: `${piece.x * scaleX}px`,
                                    top: `${piece.y * scaleY}px`,
                                    width: `${piece.width * scaleX}px`,
                                    height: `${piece.height * scaleY}px`,
                                  }}
                                >
                                  {piece.name && (
                                    <span
                                      className="p-1 text-black text-center"
                                      style={{
                                        // transform: piece.labelRotation ? `rotate(${piece.labelRotation}deg)` : 'none',
                                        fontSize: '0.6rem',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        height: '100%',
                                        width: '100%',
                                      }}
                                    >
                                      {piece.name && <div>{piece.name}</div>}
                                      {piece.width} x {piece.height}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </>
              ) : (
                <p className="text-gray-600">No visual layout generated for this data.</p>
              )}
            </div>
          </div>

          {/* Large View Modal */}
          {showLargeViewModal && optimizationResult && optimizationResult.visualLayoutSheets.length > 0 && (
            <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
              <div className="bg-white p-6 rounded-lg shadow-xl relative max-w-full max-h-full overflow-auto">
                <button
                  onClick={handleCloseLargeView}
                  className="absolute top-2 right-2 text-gray-700 hover:text-gray-900 text-2xl font-bold"
                >
                  &times;
                </button>
                <h3 className="text-2xl font-bold mb-4 text-gray-800">
                  Plywood Sheet {currentSheetIndex + 1} (Large View)
                </h3>
                {(() => {
                  const sheet = optimizationResult.visualLayoutSheets[currentSheetIndex];
                  // Use a larger display width for the modal, e.g., 1000px or fit to screen
                  const modalDisplayWidth = Math.min(window.innerWidth * 0.9, 1000); // Max 1000px or 90% of window width
                  const modalDisplayHeight = Math.round((modalDisplayWidth * sheet.stockHeight) / sheet.stockWidth);
                  const modalScaleX = modalDisplayWidth / sheet.stockWidth;
                  const modalScaleY = modalDisplayHeight / sheet.stockHeight;

                  return (
                    <div
                      className="relative border-2 border-gray-400 bg-white mx-auto"
                      style={{ width: `${modalDisplayWidth}px`, height: `${modalDisplayHeight}px` }}
                    >
                      {sheet.pieces.map((piece, index) => (
                        <div
                          key={index}
                          className={`absolute ${piece.color} border border-gray-400 flex items-center justify-center text-white text-xs font-bold overflow-hidden`}
                          style={{
                            left: `${piece.x * modalScaleX}px`,
                            top: `${piece.y * modalScaleY}px`,
                            width: `${piece.width * modalScaleX}px`,
                            height: `${piece.height * modalScaleY}px`,
                          }}
                        >
                          {piece.name && (
                            <span
                              className="p-1"
                              style={{
                                transform: piece.labelRotation ? `rotate(${piece.labelRotation}deg)` : 'none',
                                whiteSpace: 'nowrap',
                                fontSize: '0.8rem', // Slightly larger font for large view
                              }}
                            >
                              {piece.width} x {piece.height} / {piece.name}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleExportCurrentSheetPdf}
              className="px-6 py-3 rounded-lg text-white bg-green-500 hover:bg-green-600 transition-colors mr-2"
            >
              Export Current Sheet (PDF)
            </button>
            <button
              onClick={handleExportAllSheetsPdf}
              className="px-6 py-3 rounded-lg text-white bg-blue-500 hover:bg-blue-600 transition-colors"
            >
              Export All Sheets (PDF)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};