import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Loader } from '../components/Loader'; // Assuming you have a Loader component
import { Plus } from 'lucide-react'; // For the Add Image icon

interface ProjectImage {
    id?: string; // Optional, if stored in DB
    name: string;
    url?: string; // URL after upload
    cuttingListGenerated?: boolean;
}

export const CuttingListPage: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const navigate = useNavigate();

    const [projectName, setProjectName] = useState('Loading Project...');
    const [currentImageName, setCurrentImageName] = useState('');
    const [currentImageFile, setCurrentImageFile] = useState<File | null>(null);
    const [projectImages, setProjectImages] = useState<ProjectImage[]>([
        { id: 'sample-1', name: 'Sample Image 1', url: 'https://via.placeholder.com/150/FF0000/FFFFFF?text=Image+1', cuttingListGenerated: false },
        { id: 'sample-2', name: 'Sample Image 2', url: 'https://via.placeholder.com/150/00FF00/FFFFFF?text=Image+2', cuttingListGenerated: true },
        { id: 'sample-3', name: 'Sample Image 3', url: 'https://via.placeholder.com/150/0000FF/FFFFFF?text=Image+3', cuttingListGenerated: false },
    ]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchProjectDetails = async () => {
            if (!projectId) {
                setError('Project ID is missing.');
                setProjectName('Error');
                return;
            }

            setLoading(true);
            setError(null);

            // Fetch project name
            const { data: projectData, error: projectError } = await supabase
                .from('projects')
                .select('name')
                .eq('id', projectId)
                .single();

            if (projectError) {
                setError('Failed to load project details: ' + projectError.message);
                setProjectName('Error');
                setLoading(false);
                return;
            }
            setProjectName(projectData.name);

            // Fetch existing drawings/images for the project
            const { data: drawingsData, error: drawingsError } = await supabase
                .from('drawings') // Assuming 'drawings' table stores image info
                .select('id, filename, url') // Adjust columns based on your 'drawings' table
                .eq('project_id', projectId);

            if (drawingsError) {
                setError('Failed to load project images: ' + drawingsError.message);
                setLoading(false);
                return;
            }

            const loadedImages: ProjectImage[] = drawingsData.map(d => ({
                id: d.id,
                name: d.filename,
                url: d.url,
                cuttingListGenerated: false, // You might fetch this status from DB too
            }));
            setProjectImages(loadedImages);
            setLoading(false);
        };

        fetchProjectDetails();
    }, [projectId]);

    const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setCurrentImageFile(e.target.files[0]);
        } else {
            setCurrentImageFile(null);
        }
    };

    const handleAddImage = async () => {
        if (!currentImageName || !currentImageFile) {
            setError('Please enter an image name and select a file.');
            return;
        }
        setLoading(true);
        setError(null);
        const filePath = `${projectId}/${currentImageFile.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('drawings')
            .upload(filePath, currentImageFile, {
                cacheControl: '3600',
                upsert: false
            });

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('drawings')
            .getPublicUrl(filePath);

        // Save image metadata to 'drawings' table
        const { data: drawingInsertData, error: drawingInsertError } = await supabase
            .from('drawings')
            .insert([
                {
                    project_id: projectId,
                    filename: currentImageName,
                    url: publicUrl,
                },
            ])
            .select()
            .single();

        if (drawingInsertError) {
            setError('Failed to save image details: ' + drawingInsertError.message);
            setLoading(false);
            return;
        }
        setProjectImages((prev) => [
            ...prev,
            {
                id: drawingInsertData.id,
                name: currentImageName,
                url: publicUrl,
                cuttingListGenerated: false,
            },
        ]);

        setCurrentImageName('');
        setCurrentImageFile(null);
        // Clear file input visually
        const fileInput = document.getElementById('image-upload-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';

        setLoading(false);
    };

    const handleGetCuttingList = async (image: ProjectImage) => {
        navigate(`/analyze/${projectId}/${image.id}`)
    };

    if (loading && !projectName) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 max-w-4xl mx-auto text-red-600 bg-red-100 border border-red-400 rounded-lg">
                <h2 className="text-xl font-bold mb-4">Error</h2>
                <p>{error}</p>
                <button onClick={() => navigate(-1)} className="mt-4 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600">
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-6xl mx-auto bg-gray-100 min-h-screen">
            <h1 className="text-3xl font-bold mb-6 text-gray-800">Project: {projectName}</h1>

            <div className="bg-white p-6 rounded-xl shadow-lg mb-8"> {/* Updated shadow and border-radius */}
                <h2 className="text-2xl font-semibold mb-6 text-gray-700">Add New Image</h2> {/* Increased font size */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end"> {/* Increased gap */}
                    <div>
                        <label htmlFor="image-name" className="block text-sm font-medium text-gray-700 mb-2"> {/* Added mb-2 */}
                            Enter Image name
                        </label>
                        <input
                            type="text"
                            id="image-name"
                            value={currentImageName}
                            onChange={(e) => setCurrentImageName(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200" 
                            placeholder="e.g., Front View"
                        />
                    </div>
                    <div>
                        <label htmlFor="image-upload-input" className="block text-sm font-medium text-gray-700 mb-2"> {/* Added mb-2 */}
                            Upload Image
                        </label>
                        <input
                            type="file"
                            id="image-upload-input"
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all duration-200" 
                        />
                    </div>
                    <div className="flex items-center justify-end"> {/* Added justify-end for button alignment */}
                        <button
                            onClick={handleAddImage}
                            disabled={!currentImageName || !currentImageFile || loading}
                            className="w-full px-6 py-2.5 rounded-lg text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md" 
                            title="Add Image to Project"
                        >
                            Add Images
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-lg"> {/* Updated shadow and border-radius */}
                <h2 className="text-2xl font-semibold mb-6 text-gray-700">View All Images</h2> {/* Increased font size */}
                {projectImages.length === 0 && !loading && (
                    <p className="text-gray-500 text-center py-4">No images added to this project yet.</p> 
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"> {/* Increased gap */}
                    {projectImages.map((image) => (
                        <div key={image.id || image.name} className="border border-gray-200 rounded-lg p-4 flex flex-col items-center bg-white shadow-sm hover:shadow-md transition-all duration-200"> {/* Added shadow and hover effect */}
                            <p className="font-medium text-lg text-gray-800 mb-3">{image.name}</p> {/* Increased font size and margin */}
                            {image.url && (
                                <img src={image.url} alt={image.name} className="w-full h-40 object-cover rounded-md mb-4 border border-gray-200" /> 
                            )}
                            <button
                                onClick={() => handleGetCuttingList(image)}
                                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 text-base font-medium transition-all duration-200" 
                            >
                                Get Cutting List
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};