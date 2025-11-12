
"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Crop,
  Download,
  FileImage,
  RotateCcw,
  RotateCw,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
  Settings,
  Grid,
  FileText,
  Palette,
  Eye,
  X,
  RefreshCcw,
  Wand2,
  Trash2,
  Maximize,
  Type,
  Paintbrush,
  Timer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Header from '@/components/header';
import { useToast } from '@/hooks/use-toast';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PASSPORT_SIZES } from '@/lib/constants';
import type { PassportSize } from '@/lib/constants';
import jsPDF from 'jspdf';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { SavedPhoto, SavedPhotoSettings } from '@/lib/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


type CanvasFilter = {
  brightness: number;
  contrast: number;
  saturate: number;
  sharpness: number; // Not a direct CSS filter, will need custom logic if possible
  grayscale: number;
  sepia: number;
};

type FillerPhotoPlacement = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
type FillerPhotoArrangement = 'row' | 'column';


const DPI = 300;

function CameraView({
  onCapture,
  onClose,
}: {
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [timer, setTimer] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    let stream: MediaStream | null = null;
    const getCameraPermission = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Camera API not available in this browser.');
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this app.',
        });
      }
    };

    getCameraPermission();

    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [toast]);
  
  useEffect(() => {
    let countdownInterval: NodeJS.Timeout | null = null;
    if (countdown > 0) {
      countdownInterval = setInterval(() => {
        setCountdown(c => c - 1);
      }, 1000);
    } else if (countdown === 0 && timer > 0) {
      handleCapture();
      setTimer(0);
    }
    return () => {
      if(countdownInterval) clearInterval(countdownInterval);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, timer]);

  const startTimer = (seconds: number) => {
    setTimer(seconds);
    setCountdown(seconds);
  }

  const handleCapture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        onCapture(canvas.toDataURL('image/jpeg'));
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-background z-50 flex flex-col items-center justify-center p-4">
       <Button variant="ghost" size="icon" className="absolute top-4 right-4" onClick={onClose}>
        <X className="h-6 w-6" />
      </Button>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Use Camera</CardTitle>
          <CardDescription>Position your face in the center and capture your photo.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="w-full aspect-video bg-muted rounded-md overflow-hidden relative">
            <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
             {countdown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <span className="text-white text-9xl font-bold">{countdown}</span>
                </div>
             )}
            {hasCameraPermission === false && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Alert variant="destructive" className="w-auto">
                    <Camera className="h-4 w-4" />
                    <AlertTitle>Camera Access Required</AlertTitle>
                    <AlertDescription>
                        Please allow camera access to use this feature.
                    </AlertDescription>
                </Alert>
              </div>
            )}
             {hasCameraPermission === null && (
                 <div className="absolute inset-0 flex items-center justify-center">
                    <p>Requesting camera permission...</p>
                 </div>
             )}
          </div>
          <div className="flex gap-2">
            <Button size="lg" onClick={handleCapture} disabled={!hasCameraPermission || countdown > 0}>
                <Camera className="mr-2" /> Capture Now
            </Button>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="lg" variant="outline" onClick={() => startTimer(3)} disabled={!hasCameraPermission || countdown > 0}>
                      <Timer className="mr-2" /> 3s
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>3-second timer</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="lg" variant="outline" onClick={() => startTimer(5)} disabled={!hasCameraPermission || countdown > 0}>
                      <Timer className="mr-2" /> 5s
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>5-second timer</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


export default function ProPassportStudioPage() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [originalImageSrc, setOriginalImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [filters, setFilters] = useState<CanvasFilter>({ brightness: 100, contrast: 100, saturate: 100, sharpness: 0, grayscale: 0, sepia: 0 });
  const [bgColor, setBgColor] = useState('#ffffff');
  const [activeStandard, setActiveStandard] = useState<PassportSize>(PASSPORT_SIZES[0]);
  const [copies, setCopies] = useState<number>(8);
  const [addCutLines, setAddCutLines] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [pageMargin, setPageMargin] = useState(15);
  const [photoSpacing, setPhotoSpacing] = useState(5);
  const [activeTab, setActiveTab] = useState('crop');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [outputFormat, setOutputFormat] = useState<'png' | 'jpeg'>('png');
  const [jpegQuality, setJpegQuality] = useState(92);
  const [addFillerPhotos, setAddFillerPhotos] = useState(true);
  const [fillerPhotoCount, setFillerPhotoCount] = useState(4);
  const [fillerPhotoPlacement, setFillerPhotoPlacement] = useState<FillerPhotoPlacement>('bottom-right');
  const [fillerPhotoArrangement, setFillerPhotoArrangement] = useState<FillerPhotoArrangement>('row');
  const [addPhotoBorder, setAddPhotoBorder] = useState(false);
  const [photoBorderWidth, setPhotoBorderWidth] = useState(2);
  const [photoBorderColor, setPhotoBorderColor] = useState('#000000');
  const [pageBgColor, setPageBgColor] = useState('#ffffff');
  const [addWatermark, setAddWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState('ProPassport Studio');
  const [watermarkOpacity, setWatermarkOpacity] = useState(20);
  const [watermarkSize, setWatermarkSize] = useState(48);


  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  
  useEffect(() => {
    // Check for reprint data on mount
    const reprintDataStr = sessionStorage.getItem('reprintData');
    if (reprintDataStr) {
      try {
        const reprintData: SavedPhoto = JSON.parse(reprintDataStr);
        handleImageLoad(reprintData.originalImageSrc, (img) => {
            setSourceImage(img);
            // Restore all settings
            const s = reprintData.settings;
            setZoom(s.zoom);
            setRotation(s.rotation);
            setOffset(s.offset);
            setFilters(s.filters);
            setBgColor(s.bgColor);
            setActiveStandard(PASSPORT_SIZES.find(ps => ps.name === s.standardName) || PASSPORT_SIZES[0]);
            setCopies(s.copies);
            setAddCutLines(s.addCutLines);
            setPageMargin(s.pageMargin);
            setPhotoSpacing(s.photoSpacing);
            setOutputFormat(s.outputFormat);
            setJpegQuality(s.jpegQuality);
            setAddFillerPhotos(s.addFillerPhotos);
            setFillerPhotoCount(s.fillerPhotoCount);
            setFillerPhotoPlacement(s.fillerPhotoPlacement);
            setAddPhotoBorder(s.addPhotoBorder);
            setPhotoBorderWidth(s.photoBorderWidth);
            setPhotoBorderColor(s.photoBorderColor);
            setPageBgColor(s.pageBgColor);
            setAddWatermark(s.addWatermark);
            setWatermarkText(s.watermarkText);
            setWatermarkOpacity(s.watermarkOpacity);
            setWatermarkSize(s.watermarkSize);
            setActiveTab('export');
        });
      } catch (error) {
        console.error("Failed to parse reprint data", error);
        toast({ title: "Could not load saved photo", variant: "destructive" });
      } finally {
        // Clean up sessionStorage
        sessionStorage.removeItem('reprintData');
      }
    }
  }, [toast]);

  const handleImageLoad = (src: string, callback?: (img: HTMLImageElement) => void) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setSourceImage(img);
      setOriginalImageSrc(src);
      if (callback) {
        callback(img);
      }
    };
    img.onerror = () => {
        toast({
            variant: "destructive",
            title: "Image Load Error",
            description: "There was a problem loading the image.",
        });
    };
    img.src = src;
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          variant: 'destructive',
          title: 'File too large',
          description: 'Please upload an image smaller than 10MB.',
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
            handleImageLoad(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const resetAdjustments = () => {
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setFilters({ brightness: 100, contrast: 100, saturate: 100, sharpness: 0, grayscale: 0, sepia: 0 });
    const canvas = mainCanvasRef.current;
    if (canvas && sourceImage) {
        const { displayWidth, displayHeight } = getCanvasDimensions();
        const imageAspectRatio = sourceImage.width / sourceImage.height;
        const canvasAspectRatio = displayWidth / displayHeight;
        let scale;
        if (imageAspectRatio > canvasAspectRatio) {
            scale = displayHeight / sourceImage.height;
        } else {
            scale = displayWidth / sourceImage.width;
        }
        setZoom(scale);
    } else {
        setZoom(1);
    }
  };
  
  const getCanvasDimensions = useCallback(() => {
    const widthInPixels = activeStandard.widthCm / 2.54 * DPI;
    const heightInPixels = activeStandard.heightCm / 2.54 * DPI;
    const aspectRatio = widthInPixels / heightInPixels;
    const maxWidth = 500;
    
    let displayWidth = maxWidth;
    let displayHeight = displayWidth / aspectRatio;

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      displayWidth = window.innerWidth - 64; // p-8 on parent
      displayHeight = displayWidth / aspectRatio;
    }
    
    return { displayWidth, displayHeight, widthInPixels, heightInPixels };
  }, [activeStandard]);

  useEffect(() => {
    if (sourceImage) {
      resetAdjustments();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceImage, activeStandard]);

  const drawCanvas = useCallback(() => {
    const canvas = mainCanvasRef.current;
    if (!canvas || !sourceImage) return;

    const { displayWidth, displayHeight } = getCanvasDimensions();
    canvas.width = displayWidth;
    canvas.height = displayHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%)`;
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.translate(offset.x, offset.y);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(zoom, zoom);

    ctx.drawImage(sourceImage, -sourceImage.width / 2, -sourceImage.height / 2, sourceImage.width, sourceImage.height);
    
    ctx.restore();

  }, [sourceImage, zoom, rotation, offset, filters, bgColor, getCanvasDimensions]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      setOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  const saveToHistory = (thumbnailDataUrl: string, fileName: string, fileType: 'png' | 'pdf') => {
    if (!originalImageSrc) return;
  
    const settings: SavedPhotoSettings = {
      zoom, rotation, offset, filters, bgColor, 
      standardName: activeStandard.name, copies, addCutLines, pageMargin, photoSpacing,
      outputFormat, jpegQuality, addFillerPhotos, fillerPhotoCount, fillerPhotoPlacement,
      addPhotoBorder, photoBorderWidth, photoBorderColor, pageBgColor, addWatermark,
      watermarkText, watermarkOpacity, watermarkSize,
    };
    
    const newHistoryItem: SavedPhoto = {
      id: new Date().toISOString(),
      date: new Date().toISOString(),
      thumbnail: thumbnailDataUrl, // Only store a small thumbnail
      sheetDataUrl: '', // This will not be stored anymore
      fileType: fileType,
      fileName: fileName,
      originalImageSrc: originalImageSrc,
      settings: settings,
    };
    
    const existingHistoryStr = localStorage.getItem('passportPhotoHistory');
    let existingHistory: SavedPhoto[] = [];
    if (existingHistoryStr) {
        try {
            existingHistory = JSON.parse(existingHistoryStr);
        } catch(e) {
            console.error("Could not parse history, resetting.", e);
            existingHistory = [];
        }
    }
    
    const updatedHistory = [newHistoryItem, ...existingHistory];
    
    try {
      localStorage.setItem('passportPhotoHistory', JSON.stringify(updatedHistory));
      toast({
        title: "Saved to History",
        description: "Your photo settings have been saved. You can reprint from the History page.",
      });
    } catch (error) {
      console.error("Error saving to localStorage:", error);
      // If it still fails, it might be because of other data in localStorage.
      // A more robust solution could be to use IndexedDB for larger storage.
      // For now, we'll try to prune the history.
      if (updatedHistory.length > 1) {
          try {
              localStorage.setItem('passportPhotoHistory', JSON.stringify(updatedHistory.slice(0, 10))); // Prune to 10 items
               toast({
                variant: "destructive",
                title: "Could not save to History",
                description: "Local storage is full. Older history items were removed to make space.",
              });
          } catch (e) {
              toast({
                variant: "destructive",
                title: "Could not save to History",
                description: "There was an error saving to local storage. It might be full.",
              });
          }
      } else {
          toast({
            variant: "destructive",
            title: "Could not save to History",
            description: "There was an error saving to local storage. It might be full.",
          });
      }
    }
  };

  const generateSheet = async (format: 'png' | 'pdf' | 'preview') => {
    if (!sourceImage || !mainCanvasRef.current) return;
    setGenerating(true);
    setProgress(10);
    
    await new Promise(res => setTimeout(res, 50));

    const { widthInPixels, heightInPixels } = getCanvasDimensions();
    
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = widthInPixels;
    tempCanvas.height = heightInPixels;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) {
      setGenerating(false);
      return;
    }
    
    const displayCanvas = mainCanvasRef.current;
    const imageToDraw = sourceImage;
    
    tempCtx.fillStyle = bgColor;
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    
    tempCtx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%)`;
    
    const scaleForHighRes = widthInPixels / displayCanvas.width;
    
    tempCtx.save();
    tempCtx.translate(tempCanvas.width / 2, tempCanvas.height / 2);
    tempCtx.translate(offset.x * scaleForHighRes, offset.y * scaleForHighRes);
    tempCtx.rotate(rotation * Math.PI / 180);
    tempCtx.scale(zoom * scaleForHighRes, zoom * scaleForHighRes);
    tempCtx.drawImage(imageToDraw, -imageToDraw.width / 2, -imageToDraw.height / 2, imageToDraw.width, imageToDraw.height);
    tempCtx.restore();

    if (addPhotoBorder) {
        tempCtx.strokeStyle = photoBorderColor;
        tempCtx.lineWidth = photoBorderWidth;
        tempCtx.strokeRect(0, 0, tempCanvas.width, tempCanvas.height);
    }

    setProgress(40);
    await new Promise(res => setTimeout(res, 50));

    const singlePhotoDataUrl = tempCanvas.toDataURL(`image/${outputFormat}`, jpegQuality / 100);
    const singlePhotoImage = new Image();
    
    singlePhotoImage.onload = async () => {
      setProgress(60);
      await new Promise(res => setTimeout(res, 50));

      const a4WidthPx = 8.27 * DPI;
      const a4HeightPx = 11.69 * DPI;
      const sheetCanvas = document.createElement('canvas');
      sheetCanvas.width = a4WidthPx;
      sheetCanvas.height = a4HeightPx;
      const sheetCtx = sheetCanvas.getContext('2d');
      if (!sheetCtx) {
        setGenerating(false);
        return;
      }
      sheetCtx.fillStyle = pageBgColor;
      sheetCtx.fillRect(0, 0, a4WidthPx, a4HeightPx);

      const margin = pageMargin;
      const spacing = photoSpacing;
      
      const mainPhotosBoundingBox = {
        minX: a4WidthPx,
        minY: a4HeightPx,
        maxX: 0,
        maxY: 0,
      };

      const photosPerRow = Math.floor((a4WidthPx - margin * 2 + spacing) / (widthInPixels + spacing));

      let currentX = margin;
      let currentY = margin;
      
      for (let i = 0; i < copies; i++) {
        if (currentX + widthInPixels > a4WidthPx - margin) {
            currentX = margin;
            currentY += heightInPixels + spacing;
        }

        if (currentY + heightInPixels > a4HeightPx - margin) break;
        
        sheetCtx.drawImage(singlePhotoImage, currentX, currentY);
        
        mainPhotosBoundingBox.minX = Math.min(mainPhotosBoundingBox.minX, currentX);
        mainPhotosBoundingBox.minY = Math.min(mainPhotosBoundingBox.minY, currentY);
        mainPhotosBoundingBox.maxX = Math.max(mainPhotosBoundingBox.maxX, currentX + widthInPixels);
        mainPhotosBoundingBox.maxY = Math.max(mainPhotosBoundingBox.maxY, currentY + heightInPixels);

        if (addCutLines) {
          sheetCtx.strokeStyle = '#cccccc';
          sheetCtx.lineWidth = 1;
          // Draw lines around the photo
          sheetCtx.beginPath();
          sheetCtx.moveTo(currentX, currentY);
          sheetCtx.lineTo(currentX + widthInPixels, currentY);
          sheetCtx.lineTo(currentX + widthInPixels, currentY + heightInPixels);
          sheetCtx.lineTo(currentX, currentY + heightInPixels);
          sheetCtx.lineTo(currentX, currentY);
          sheetCtx.stroke();
        }
        
        currentX += widthInPixels + spacing;
      }

      // --- Filler photos logic ---
      if (addFillerPhotos) {
        const fillerSizePx = 1 * DPI; // 1x1 inch
        const fillerPhotoGrid = [];
        
        // Find empty spots
        const isOccupied = (x: number, y: number, width: number, height: number) => {
            const passportBox = { left: mainPhotosBoundingBox.minX, top: mainPhotosBoundingBox.minY, right: mainPhotosBoundingBox.maxX, bottom: mainPhotosBoundingBox.maxY };
            const fillerBox = { left: x, top: y, right: x + width, bottom: y + height };
            // Simple check if it overlaps with the main photos block. A more robust solution would check individual photo placements.
            return fillerBox.left < passportBox.right && fillerBox.right > passportBox.left &&
                   fillerBox.top < passportBox.bottom && fillerBox.bottom > passportBox.top;
        }

        const maxFillerCols = Math.floor((a4WidthPx - margin * 2 + spacing) / (fillerSizePx + spacing));
        const maxFillerRows = Math.floor((a4HeightPx - margin * 2 + spacing) / (fillerSizePx + spacing));
        
        for (let r = 0; r < maxFillerRows; r++) {
            for (let c = 0; c < maxFillerCols; c++) {
                const x = margin + c * (fillerSizePx + spacing);
                const y = margin + r * (fillerSizePx + spacing);
                if (x + fillerSizePx <= a4WidthPx - margin && y + fillerSizePx <= a4HeightPx - margin) {
                    if (!isOccupied(x, y, fillerSizePx, fillerSizePx)) {
                       fillerPhotoGrid.push({ x, y });
                    }
                }
            }
        }
        
        let placedFillers = 0;
        let startIndex = 0;
        
        if (fillerPhotoPlacement === 'top-left') {
            startIndex = 0;
        } else if (fillerPhotoPlacement === 'top-right') {
            // This is an approximation. We sort by X descending, then Y ascending.
            fillerPhotoGrid.sort((a,b) => b.x - a.x || a.y - b.y);
        } else if (fillerPhotoPlacement === 'bottom-left') {
            // This is an approximation. We sort by Y descending, then X ascending.
            fillerPhotoGrid.sort((a,b) => b.y - a.y || a.x - b.x);
        } else if (fillerPhotoPlacement === 'bottom-right') {
            startIndex = Math.max(0, fillerPhotoGrid.length - fillerPhotoCount);
        }

        const photosToPlace = fillerPhotoGrid.slice(startIndex, startIndex + fillerPhotoCount);
        // Note: The row/column logic can be made more sophisticated
        for (const pos of photosToPlace) {
             if (placedFillers < fillerPhotoCount) {
                sheetCtx.drawImage(singlePhotoImage, 0, 0, singlePhotoImage.width, singlePhotoImage.height, pos.x, pos.y, fillerSizePx, fillerSizePx);
                 if (addCutLines) {
                    sheetCtx.beginPath();
                    sheetCtx.moveTo(pos.x, pos.y);
                    sheetCtx.lineTo(pos.x + fillerSizePx, pos.y);
                    sheetCtx.lineTo(pos.x + fillerSizePx, pos.y + fillerSizePx);
                    sheetCtx.lineTo(pos.x, pos.y + fillerSizePx);
                    sheetCtx.lineTo(pos.x, pos.y);
                    sheetCtx.stroke();
                }
                placedFillers++;
             }
        }
      }

      if (addWatermark && watermarkText) {
          sheetCtx.save();
          sheetCtx.font = `${watermarkSize}px "PT Sans"`;
          sheetCtx.fillStyle = `rgba(0, 0, 0, ${watermarkOpacity / 100})`;
          sheetCtx.textAlign = 'center';
          sheetCtx.textBaseline = 'middle';
          sheetCtx.translate(a4WidthPx / 2, a4HeightPx / 2);
          sheetCtx.rotate(-Math.PI / 4);
          // Add multiple watermarks across the page
          for (let x = -a4WidthPx; x < a4WidthPx; x += watermarkSize * 4) {
              for (let y = -a4HeightPx; y < a4HeightPx; y += watermarkSize * 4) {
                  sheetCtx.fillText(watermarkText, x, y);
              }
          }
          sheetCtx.restore();
      }

      setProgress(90);
      await new Promise(res => setTimeout(res, 50));
      
      const fileName = `passport_photos_${new Date().getTime()}.${format}`;
      const sheetDataUrl = sheetCanvas.toDataURL(`image/${outputFormat}`, jpegQuality / 100);

      if (format === 'preview') {
        setPreviewUrl(sheetDataUrl);
        setShowPreviewDialog(true);
      } else {
        // Create a thumbnail for history
        const thumbCanvas = document.createElement('canvas');
        const thumbCtx = thumbCanvas.getContext('2d');
        const thumbWidth = 200;
        thumbCanvas.width = thumbWidth;
        thumbCanvas.height = thumbWidth * (sheetCanvas.height / sheetCanvas.width);
        thumbCtx?.drawImage(sheetCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
        const thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.5); // Low quality JPEG for small size

        if (format === 'pdf') {
          const pdf = new jsPDF('p', 'in', 'a4');
          const pdfImageFormat = outputFormat.toUpperCase() as 'PNG' | 'JPEG';
          pdf.addImage(sheetDataUrl, pdfImageFormat, 0, 0, 8.27, 11.69);
          pdf.save(fileName);
          saveToHistory(thumbnailDataUrl, fileName, 'pdf');
        } else { // PNG or JPEG
          const link = document.createElement('a');
          link.href = sheetDataUrl;
          link.download = fileName;
          link.click();
          saveToHistory(thumbnailDataUrl, fileName, 'png');
        }
      }

      setProgress(100);
      setTimeout(() => {
        setGenerating(false);
        setProgress(0);
      }, 500);
    };
    singlePhotoImage.src = singlePhotoDataUrl;
  };

  const { displayWidth, displayHeight } = getCanvasDimensions();
  
  const minZoom = sourceImage && mainCanvasRef.current ? Math.max(
    (displayWidth / sourceImage.width),
    (displayHeight / sourceImage.height)
  ) : 0.1;

  if (isCameraOpen) {
    return (
      <CameraView
        onCapture={(dataUrl) => {
          handleImageLoad(dataUrl);
          setIsCameraOpen(false);
        }}
        onClose={() => setIsCameraOpen(false)}
      />
    );
  }

  if (!sourceImage) {
    return (
      <div className="flex flex-col min-h-screen bg-background font-body">
        <Header />
        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg text-center shadow-2xl">
            <CardHeader>
              <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit">
                <Crop className="w-8 h-8" />
              </div>
              <CardTitle className="font-headline text-3xl mt-4">ProPassport Studio</CardTitle>
              <CardDescription className="text-base">
                Create professional passport photos in seconds.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button size="lg" className="w-full" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mr-2 h-5 w-5" /> Upload Your Photo
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/png, image/jpeg"
              />
              <Button size="lg" variant="secondary" className="w-full" onClick={() => setIsCameraOpen(true)}>
                <Camera className="mr-2 h-5 w-5" /> Use Camera
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground font-body">
      <Header />
      <div className="flex-1 grid md:grid-cols-[350px_1fr] overflow-hidden">
        {/* Tools Panel */}
        <div className="bg-card border-r overflow-y-auto">
          <div className="flex items-center justify-between p-2 border-b">
              <Button variant="outline" size="sm" onClick={() => { setSourceImage(null); setOriginalImageSrc(null); }}><FileImage className="mr-2"/>New Photo</Button>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={resetAdjustments}><RefreshCcw className="h-4 w-4"/></Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Reset all crop & adjustment settings</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="crop"><Crop className="mr-2" /> Crop</TabsTrigger>
              <TabsTrigger value="adjustments"><Palette className="mr-2" /> Adjust</TabsTrigger>
              <TabsTrigger value="export"><Settings className="mr-2" /> Export</TabsTrigger>
            </TabsList>
            <TabsContent value="crop" className="px-6 space-y-6 pt-4">
              <div className="space-y-3">
                <Label htmlFor="zoom" className="flex items-center"><ZoomIn className="mr-2 h-4 w-4" />Zoom</Label>
                <Slider id="zoom" value={[zoom]} onValueChange={([val]) => setZoom(val)} min={minZoom} max={minZoom * 5} step={0.01} />
              </div>
              <div className="space-y-3">
                <Label className="flex items-center"><RotateCw className="mr-2 h-4 w-4" />Rotate</Label>
                <div className="grid grid-cols-2 gap-2">
                  <TooltipProvider>
                     <Tooltip>
                        <TooltipTrigger asChild>
                           <Button variant="outline" onClick={() => setRotation(r => r - 90)}><RotateCcw className="mr-2 h-4 w-4" />-90°</Button>
                        </TooltipTrigger>
                        <TooltipContent>
                           <p>Rotate Left</p>
                        </TooltipContent>
                     </Tooltip>
                     <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="outline" onClick={() => setRotation(r => r + 90)}><RotateCw className="mr-2 h-4 w-4" />+90°</Button>
                        </TooltipTrigger>
                        <TooltipContent>
                           <p>Rotate Right</p>
                        </TooltipContent>
                     </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="adjustments" className="px-6 space-y-6 pt-4">
              <div className="space-y-3">
                <Label htmlFor="brightness" className="flex justify-between"><span>Brightness</span><span>{filters.brightness}%</span></Label>
                <Slider id="brightness" value={[filters.brightness]} onValueChange={([val]) => setFilters(f => ({...f, brightness: val}))} min={50} max={150} step={1} />
              </div>
              <div className="space-y-3">
                <Label htmlFor="contrast" className="flex justify-between"><span>Contrast</span><span>{filters.contrast}%</span></Label>
                <Slider id="contrast" value={[filters.contrast]} onValueChange={([val]) => setFilters(f => ({...f, contrast: val}))} min={50} max={150} step={1} />
              </div>
              <div className="space-y-3">
                <Label htmlFor="saturation" className="flex justify-between"><span>Saturation</span><span>{filters.saturate}%</span></Label>
                <Slider id="saturation" value={[filters.saturate]} onValueChange={([val]) => setFilters(f => ({...f, saturate: val}))} min={0} max={200} step={1} />
              </div>
               <Separator className="my-4"/>
              <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                <Label htmlFor="grayscale" className="flex flex-col gap-1">
                  <span className="flex items-center">Grayscale</span>
                  <span className="font-normal leading-snug text-muted-foreground">Convert photo to black and white.</span>
                </Label>
                <Switch id="grayscale" checked={filters.grayscale > 0} onCheckedChange={(checked) => setFilters(f => ({...f, grayscale: checked ? 100: 0}))} />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                <Label htmlFor="sepia" className="flex flex-col gap-1">
                  <span className="flex items-center">Sepia</span>
                  <span className="font-normal leading-snug text-muted-foreground">Apply a vintage sepia effect.</span>
                </Label>
                <Switch id="sepia" checked={filters.sepia > 0} onCheckedChange={(checked) => setFilters(f => ({...f, sepia: checked ? 100 : 0}))} />
              </div>
            </TabsContent>
            <TabsContent value="export" className="px-6 space-y-6 pt-4 pb-8">
              <div className="space-y-3">
                <Label htmlFor="size-template">Size Template</Label>
                <Select value={activeStandard.name} onValueChange={(val) => setActiveStandard(PASSPORT_SIZES.find(s => s.name === val) || PASSPORT_SIZES[0])}>
                  <SelectTrigger id="size-template">
                    <SelectValue placeholder="Select a country standard" />
                  </SelectTrigger>
                  <SelectContent>
                    {PASSPORT_SIZES.map(size => <SelectItem key={size.name} value={size.name}>{size.name} ({size.widthCm}x{size.heightCm} cm)</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              
              <Separator />

              <div className="space-y-3">
                <Label>Output Format</Label>
                <RadioGroup value={outputFormat} onValueChange={(v) => setOutputFormat(v as 'png' | 'jpeg')} className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="png" id="png" />
                    <Label htmlFor="png">PNG</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="jpeg" id="jpeg" />
                    <Label htmlFor="jpeg">JPEG</Label>
                  </div>
                </RadioGroup>
              </div>

              {outputFormat === 'jpeg' && (
                <div className="space-y-3">
                  <Label htmlFor="jpeg-quality" className="flex justify-between"><span>JPEG Quality</span><span>{jpegQuality}</span></Label>
                  <Slider id="jpeg-quality" value={[jpegQuality]} onValueChange={([val]) => setJpegQuality(val)} min={10} max={100} step={1} />
                </div>
              )}

              <div className="space-y-3">
                <Label htmlFor="copies" className="flex items-center"><Grid className="mr-2 h-4 w-4" />Number of Copies</Label>
                <Input
                  id="copies"
                  type="number"
                  value={copies}
                  onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  min="1"
                />
              </div>
                <div className="space-y-3">
                    <Label htmlFor="page-margin" className="flex justify-between"><span>Page Margin (px)</span><span>{pageMargin}</span></Label>
                    <Slider id="page-margin" value={[pageMargin]} onValueChange={([val]) => setPageMargin(val)} min={0} max={100} step={1} />
                </div>
                <div className="space-y-3">
                    <Label htmlFor="photo-spacing" className="flex justify-between"><span>Photo Spacing (px)</span><span>{photoSpacing}</span></Label>
                    <Slider id="photo-spacing" value={[photoSpacing]} onValueChange={([val]) => setPhotoSpacing(val)} min={0} max={50} step={1} />
                </div>

              <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                <Label htmlFor="cut-lines" className="flex flex-col gap-1">
                  <span>Add Cut Lines</span>
                  <span className="font-normal leading-snug text-muted-foreground">Add thin lines for easy cutting.</span>
                </Label>
                <Switch id="cut-lines" checked={addCutLines} onCheckedChange={setAddCutLines} />
              </div>

              <div className="rounded-lg border p-3 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="fill-space" className="flex flex-col gap-1">
                    <span className="flex items-center"><Maximize className="mr-2 h-4 w-4 text-primary"/>Add 1x1 Photos</span>
                    <span className="font-normal leading-snug text-muted-foreground">Fill empty space with smaller photos.</span>
                  </Label>
                  <Switch id="fill-space" checked={addFillerPhotos} onCheckedChange={setAddFillerPhotos} />
                </div>
                {addFillerPhotos && (
                  <div className='space-y-3 animation-in fade-in'>
                    <div className="space-y-2">
                       <Label htmlFor="filler-count">Number of 1x1 Photos</Label>
                       <Select value={String(fillerPhotoCount)} onValueChange={v => setFillerPhotoCount(Number(v))}>
                          <SelectTrigger id="filler-count">
                              <SelectValue/>
                          </SelectTrigger>
                          <SelectContent>
                              {Array.from({length: 10}, (_, i) => i + 1).map(num => 
                                <SelectItem key={num} value={String(num)}>{num}</SelectItem>
                              )}
                          </SelectContent>
                       </Select>
                    </div>
                     <div className="space-y-2">
                       <Label htmlFor="filler-placement">Placement</Label>
                       <Select value={fillerPhotoPlacement} onValueChange={v => setFillerPhotoPlacement(v as FillerPhotoPlacement)}>
                          <SelectTrigger id="filler-placement">
                              <SelectValue/>
                          </SelectTrigger>
                          <SelectContent>
                              <SelectItem value="top-left">Top Left</SelectItem>
                              <SelectItem value="top-right">Top Right</SelectItem>
                              <SelectItem value="bottom-left">Bottom Left</SelectItem>
                              <SelectItem value="bottom-right">Bottom Right</SelectItem>
                          </SelectContent>
                       </Select>
                    </div>
                     <div className="space-y-2">
                       <Label htmlFor="filler-arrangement">Arrangement</Label>
                       <Select value={fillerPhotoArrangement} onValueChange={v => setFillerPhotoArrangement(v as FillerPhotoArrangement)}>
                          <SelectTrigger id="filler-arrangement">
                              <SelectValue/>
                          </SelectTrigger>
                          <SelectContent>
                              <SelectItem value="row">Row</SelectItem>
                              <SelectItem value="column">Column</SelectItem>
                          </SelectContent>
                       </Select>
                    </div>
                  </div>
                )}
              </div>
              
              <Separator />

              <div className="rounded-lg border p-3 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="add-photo-border" className="flex flex-col gap-1">
                      <span className="flex items-center"><Paintbrush className="mr-2 h-4 w-4 text-primary"/>Add Photo Border</span>
                      <span className="font-normal leading-snug text-muted-foreground">Add a border to each photo.</span>
                    </Label>
                    <Switch id="add-photo-border" checked={addPhotoBorder} onCheckedChange={setAddPhotoBorder} />
                  </div>
                  {addPhotoBorder && (
                    <div className='space-y-3 animation-in fade-in'>
                        <div className="space-y-3">
                            <Label htmlFor="border-width" className="flex justify-between"><span>Border Width (px)</span><span>{photoBorderWidth}</span></Label>
                            <Slider id="border-width" value={[photoBorderWidth]} onValueChange={([val]) => setPhotoBorderWidth(val)} min={1} max={20} step={1} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="border-color">Border Color</Label>
                          <Input id="border-color" type="color" value={photoBorderColor} onChange={e => setPhotoBorderColor(e.target.value)} className="w-full h-10 p-1" />
                        </div>
                    </div>
                  )}
              </div>

               <div className="rounded-lg border p-3 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="add-watermark" className="flex flex-col gap-1">
                      <span className="flex items-center"><Type className="mr-2 h-4 w-4 text-primary"/>Add Watermark</span>
                      <span className="font-normal leading-snug text-muted-foreground">Add text overlay on the sheet.</span>
                    </Label>
                    <Switch id="add-watermark" checked={addWatermark} onCheckedChange={setAddWatermark} />
                  </div>
                  {addWatermark && (
                    <div className='space-y-3 animation-in fade-in'>
                        <div className="space-y-2">
                           <Label htmlFor="watermark-text">Watermark Text</Label>
                           <Input id="watermark-text" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
                        </div>
                        <div className="space-y-3">
                            <Label htmlFor="watermark-opacity" className="flex justify-between"><span>Opacity</span><span>{watermarkOpacity}%</span></Label>
                            <Slider id="watermark-opacity" value={[watermarkOpacity]} onValueChange={([val]) => setWatermarkOpacity(val)} min={5} max={100} step={1} />
                        </div>
                        <div className="space-y-3">
                            <Label htmlFor="watermark-size" className="flex justify-between"><span>Font Size</span><span>{watermarkSize}px</span></Label>
                            <Slider id="watermark-size" value={[watermarkSize]} onValueChange={([val]) => setWatermarkSize(val)} min={12} max={128} step={1} />
                        </div>
                    </div>
                  )}
              </div>
                <div className="space-y-3 rounded-lg border p-3 shadow-sm">
                    <Label htmlFor="page-bg-color" className="flex items-center">Page Background Color</Label>
                    <Input id="page-bg-color" type="color" value={pageBgColor} onChange={e => setPageBgColor(e.target.value)} className="w-full h-10 p-1" />
                </div>


              {generating && (
                <div className="space-y-2 pt-4">
                  <Label className="text-primary">Generating your sheet...</Label>
                  <Progress value={progress} className="w-full" />
                </div>
              )}

              <div className="space-y-2 pt-4">
                <Button size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => generateSheet(outputFormat)} disabled={generating}>
                  <Download className="mr-2 h-5 w-5" /> Save as {outputFormat.toUpperCase()}
                </Button>
                <Button size="lg" variant="secondary" className="w-full" onClick={() => generateSheet('pdf')} disabled={generating}>
                  <FileText className="mr-2 h-5 w-5" /> Save as PDF for Print
                </Button>
                <Button size="lg" variant="outline" className="w-full" onClick={() => generateSheet('preview')} disabled={generating}>
                  <Eye className="mr-2 h-5 w-5" /> Preview Sheet
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Canvas Area */}
        <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 bg-gray-900 overflow-auto">
            <div className={`relative ${activeTab !== 'crop' ? 'hidden' : ''}`} style={{ width: displayWidth, height: displayHeight }}>
                  <canvas
                  ref={mainCanvasRef}
                  className="rounded-lg shadow-lg"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                  />
                  <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                  {Math.round(activeStandard.widthCm * 10)}x{Math.round(activeStandard.heightCm * 10)} mm
                  </div>
                  <div className="absolute top-2 right-2 flex flex-col gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                           <Button size="icon" variant="outline" onClick={() => setZoom(z => Math.min(z * 1.1, minZoom * 5))}><ZoomIn /></Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Zoom In</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon" variant="outline" onClick={() => setZoom(z => Math.max(z / 1.1, minZoom))}><ZoomOut /></Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Zoom Out</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
              </div>
             {activeTab !== 'crop' && (
                <div className="w-full h-full flex items-center justify-center p-4">
                   <Card className="max-w-md text-center bg-transparent border-0 shadow-none">
                      <CardHeader>
                        <div className="mx-auto bg-primary/20 text-primary rounded-full p-4 w-fit mb-4">
                            <Settings className="w-10 h-10" />
                        </div>
                        <CardTitle className="text-white">Adjust Settings</CardTitle>
                      </CardHeader>
                      <CardContent>
                          <p className="text-muted-foreground">
                            Use the panels on the left to make adjustments. The crop view is disabled, but your changes will be applied.
                          </p>
                      </CardContent>
                   </Card>
                </div>
             )}
        </main>
      </div>
      <Dialog open={showPreviewDialog} onOpenChange={(open) => {
          if (!open) {
              setPreviewUrl(null);
          }
          setShowPreviewDialog(open);
      }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Sheet Preview</DialogTitle>
          </DialogHeader>
          {previewUrl ? (
            <div className="p-4 bg-muted rounded-md">
              { /* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Passport photo sheet preview" className="w-full h-auto object-contain rounded-md border" />
            </div>
          ) : (
            <div className="flex items-center justify-center h-64">
                <p>Generating preview...</p>
            </div>
          )}
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
}

    