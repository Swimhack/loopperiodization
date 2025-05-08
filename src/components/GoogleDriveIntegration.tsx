
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { FolderOpen } from 'lucide-react';

// Google API client ID (you need to replace this with your own from Google Cloud Console)
const CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID';
const API_KEY = 'YOUR_GOOGLE_API_KEY';
const SCOPES = 'https://www.googleapis.com/auth/drive.readonly';

interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
}

interface GoogleDriveIntegrationProps {
  onFileSelect: (file: File) => void;
}

const GoogleDriveIntegration: React.FC<GoogleDriveIntegrationProps> = ({ onFileSelect }) => {
  const [isLoadingGoogleDriveApi, setIsLoadingGoogleDriveApi] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<GoogleDriveFile[]>([]);

  useEffect(() => {
    // Load the Google API client library
    const loadGoogleDriveApi = () => {
      setIsLoadingGoogleDriveApi(true);
      
      const script = document.createElement('script');
      script.src = 'https://apis.google.com/js/api.js';
      script.onload = () => {
        window.gapi.load('client:auth2', initClient);
      };
      script.onerror = () => {
        console.error('Failed to load Google API script');
        toast.error('Failed to load Google Drive');
        setIsLoadingGoogleDriveApi(false);
      };
      
      document.body.appendChild(script);
    };

    const initClient = () => {
      window.gapi.client
        .init({
          apiKey: API_KEY,
          clientId: CLIENT_ID,
          scope: SCOPES,
          discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
        })
        .then(() => {
          // Listen for sign-in state changes
          window.gapi.auth2.getAuthInstance().isSignedIn.listen(updateSigninStatus);
          
          // Handle the initial sign-in state
          updateSigninStatus(window.gapi.auth2.getAuthInstance().isSignedIn.get());
          setIsLoadingGoogleDriveApi(false);
        })
        .catch((error: any) => {
          console.error('Error initializing Google Drive API', error);
          toast.error('Error connecting to Google Drive');
          setIsLoadingGoogleDriveApi(false);
        });
    };

    const updateSigninStatus = (isSignedIn: boolean) => {
      setIsSignedIn(isSignedIn);
    };

    loadGoogleDriveApi();

    return () => {
      // Cleanup if needed
    };
  }, []);

  const handleAuthClick = () => {
    if (window.gapi && window.gapi.auth2) {
      if (!isSignedIn) {
        window.gapi.auth2.getAuthInstance().signIn();
      } else {
        window.gapi.auth2.getAuthInstance().signOut();
      }
    } else {
      toast.error('Google Drive API not loaded');
    }
  };

  const listFiles = () => {
    window.gapi.client.drive.files
      .list({
        pageSize: 20,
        fields: 'files(id, name, mimeType, thumbnailLink)',
        q: "mimeType contains 'image/'", // Only fetch images
      })
      .then((response: any) => {
        const files = response.result.files;
        setSelectedFiles(files);
        
        if (files && files.length > 0) {
          toast.success(`Found ${files.length} images in your Google Drive`);
        } else {
          toast.info('No images found in your Google Drive');
        }
      })
      .catch((error: any) => {
        console.error('Error listing files:', error);
        toast.error('Error fetching files from Google Drive');
      });
  };

  const downloadFile = (fileId: string, fileName: string) => {
    toast.info(`Downloading ${fileName}...`);
    
    window.gapi.client.drive.files
      .get({
        fileId: fileId,
        alt: 'media',
      })
      .then((response: any) => {
        // Convert the response to a Blob
        const blob = new Blob([response.body], { type: 'image/*' });
        
        // Create a File object from the Blob
        const file = new File([blob], fileName, { type: 'image/*' });
        
        // Call the onFileSelect callback with the downloaded file
        onFileSelect(file);
        toast.success(`Successfully imported ${fileName}`);
      })
      .catch((error: any) => {
        console.error('Error downloading file:', error);
        toast.error(`Error downloading ${fileName}`);
      });
  };

  if (isLoadingGoogleDriveApi) {
    return <Button disabled>Loading Google Drive...</Button>;
  }

  return (
    <div className="space-y-4">
      <Button
        variant="outline"
        onClick={handleAuthClick}
        className="flex items-center gap-2"
      >
        {isSignedIn ? 'Sign Out of Google Drive' : 'Connect Google Drive'}
      </Button>

      {isSignedIn && (
        <>
          <Button 
            onClick={listFiles} 
            className="flex items-center gap-2"
            variant="outline"
          >
            <FolderOpen className="h-4 w-4" />
            Browse Google Drive Images
          </Button>

          {selectedFiles.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
              {selectedFiles.map((file) => (
                <div
                  key={file.id}
                  onClick={() => downloadFile(file.id, file.name)}
                  className="relative cursor-pointer rounded-md overflow-hidden border border-border hover:border-primary transition-colors"
                >
                  {file.thumbnailLink ? (
                    <img
                      src={file.thumbnailLink}
                      alt={file.name}
                      className="w-full h-32 object-cover"
                    />
                  ) : (
                    <div className="w-full h-32 bg-muted flex items-center justify-center text-muted-foreground">
                      No preview
                    </div>
                  )}
                  <div className="text-xs p-2 truncate">{file.name}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

// Add TypeScript global declaration for gapi
declare global {
  interface Window {
    gapi: any;
  }
}

export default GoogleDriveIntegration;
