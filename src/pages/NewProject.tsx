import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Loader } from '../components/Loader';
import { Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const NewProject: React.FC = () => {
  const [projectName, setProjectName] = useState('');
  const [drawings, setDrawings] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Add these new state declarations
  const [projectType, setProjectType] = useState('');
  const [clientName, setClientName] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [designerName, setDesignerName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [factoryName, setFactoryName] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setDrawings(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Create project
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .insert([
          {
            name: projectName,
            user_id: user.id,
            project_type: projectType, // New field
            client_name: clientName,   // New field
            employee_name: employeeName, // New field
            designer_name: designerName, // New field
            branch_name: branchName,   // New field
            factory_name: factoryName, // New field
          }
        ])
        .select()
        .single();

      if (projectError) throw projectError;

      // Upload drawings
      for (const drawing of drawings) {
        const filename = `${project.id}/${Date.now()}-${drawing.name}`;
        const { error: uploadError, data } = await supabase.storage
          .from('drawings')
          .upload(filename, drawing);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('drawings')
          .getPublicUrl(filename);

        // Save drawing reference
        const { error: drawingError } = await supabase
          .from('drawings')
          .insert([
            { project_id: project.id, url: publicUrl }
          ]);

        if (drawingError) throw drawingError;
      }

      navigate(`/analyze/${project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Updated container styling */}
      <div className="bg-white rounded-xl shadow-lg p-6 transition-all duration-300">
        <h1 className="text-2xl font-bold mb-6">Create New Project</h1>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6"> {/* Adjusted gap */}
            <div>
              {/* Updated label styling */}
              <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-2">
                Project Name
              </label>
              {/* Updated input styling and added placeholder */}
              <input
                type="text"
                id="projectName"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                placeholder="Enter project name"
                required
              />
            </div>
            <div>
              {/* Updated label styling */}
              <label htmlFor="projectType" className="block text-sm font-medium text-gray-700 mb-2">
                Project Type
              </label>
              {/* Updated input styling and added placeholder */}
              <input
                type="text"
                id="projectType"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                placeholder="Enter project type"
                required
              />
            </div>
          </div>

          <div>
            {/* Updated label styling */}
            <label htmlFor="clientName" className="block text-sm font-medium text-gray-700 mb-2">
              Client Name
            </label>
            {/* Updated input styling and added placeholder */}
            <input
              type="text"
              id="clientName"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
              placeholder="Enter client name"
              required
            />
          </div>

          <div>
            {/* Updated label styling */}
            <label htmlFor="employeeName" className="block text-sm font-medium text-gray-700 mb-2">
              Employee Name
            </label>
            {/* Updated input styling and added placeholder */}
            <input
              type="text"
              id="employeeName"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
              placeholder="Enter employee name"
              required
            />
          </div>

          <div>
            {/* Updated label styling */}
            <label htmlFor="designerName" className="block text-sm font-medium text-gray-700 mb-2">
              Designer Name
            </label>
            {/* Updated input styling and added placeholder */}
            <input
              type="text"
              id="designerName"
              value={designerName}
              onChange={(e) => setDesignerName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
              placeholder="Enter designer name"
              required
            />
          </div>

          <div>
            {/* Updated label styling */}
            <label htmlFor="branchName" className="block text-sm font-medium text-gray-700 mb-2">
              Branch Name
            </label>
            {/* Updated input styling and added placeholder */}
            <input
              type="text"
              id="branchName"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
              placeholder="Enter branch name"
              required
            />
          </div>

          <div>
            {/* Updated label styling */}
            <label htmlFor="factoryName" className="block text-sm font-medium text-gray-700 mb-2">
              Factory Name
            </label>
            {/* Updated input styling and added placeholder */}
            <input
              type="text"
              id="factoryName"
              value={factoryName}
              onChange={(e) => setFactoryName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
              placeholder="Enter factory name"
              required
            />
          </div>

          <div>
            {/* Updated label styling */}
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload Drawings
            </label>
            {/* Updated file upload div styling and removed lucide icon */}
            <div className="mt-1 flex justify-center px-6 py-4 border-2 border-gray-300 border-dashed rounded-lg hover:border-indigo-500 transition-all duration-200">
              <div className="space-y-1 text-center">
                {/* Removed <Upload /> icon */}
                <div className="flex text-sm text-gray-600">
                  <label
                    htmlFor="drawings"
                    className="relative cursor-pointer rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"
                  >
                    <span>Upload files</span>
                    <input
                      id="drawings"
                      name="drawings"
                      type="file"
                      className="sr-only"
                      multiple
                      accept="image/*,.pdf"
                      onChange={handleFileChange}
                      required
                    />
                  </label>
                  {/* Removed "or drag and drop" text */}
                </div>
                <p className="text-xs text-gray-500">
                  PNG, JPG, PDF up to 10MB
                </p>
              </div>
            </div>
          </div>

          {drawings.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700">Selected Files:</h3>
              <ul className="mt-2 divide-y divide-gray-200">
                {drawings.map((file, index) => (
                  <li key={index} className="py-2 text-sm text-gray-600">
                    {file.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Updated button styling */}
          <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto flex justify-center items-center px-4 py-2.5 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader size="small" />
                  <span className="ml-2">Creating Project...</span>
                </>
              ) : (
                'Create Project'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};