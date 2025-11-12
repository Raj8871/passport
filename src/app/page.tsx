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
  Minus,
  Plus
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

type CanvasFilter = {
  brightness: number;
  contrast: number;
  saturate: number;
  sharpness: number; // Not a direct CSS filter, will need custom logic if possible
};

const DPI = 300;

export default function ProPassportStudioPage() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [filters, setFilters] = useState<CanvasFilter>({ brightness: 100, contrast: 100, saturate: 100, sharpness: 0 });
  const [bgColor, setBgColor] = useState('#ffffff');
  const [activeStandard, setActiveStandard] = useState<PassportSize>(PASSPORT_SIZES[0]);
  const [copies, setCopies] = useState<number>(8);
  const [addCutLines, setAddCutLines] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);


  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();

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
        const img = new Image();
        img.onload = () => {
          setSourceImage(img);
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const resetAdjustments = () => {
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setFilters({ brightness: 100, contrast: 100, saturate: 100, sharpness: 0 });
    // Reset zoom based on the new image and canvas size
    const canvas = mainCanvasRef.current;
    if (canvas && sourceImage) {
        const { displayWidth, displayHeight } = getCanvasDimensions();
        const scaleX = displayWidth / sourceImage.width;
        const scaleY = displayHeight / sourceImage.height;
        setZoom(Math.min(scaleX, scaleY));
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
    if (sourceImage && mainCanvasRef.current) {
        resetAdjustments();
    }
  }, [sourceImage]);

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
    
    ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%)`;
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);
    ctx.rotate(rotation * Math.PI / 180);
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

  const generateSheet = async (format: 'png' | 'pdf') => {
    if (!sourceImage || !mainCanvasRef.current) return;
    setGenerating(true);
    setProgress(10);
    
    // Use a short timeout to allow UI to update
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

    // Draw final cropped image to temp canvas
    tempCtx.fillStyle = bgColor;
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tempCtx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%)`;
    tempCtx.save();
    
    // We need to calculate the total scale to apply to the temp canvas.
    // This includes the user's zoom and the ratio between the display canvas and the high-res temp canvas.
    const displayCanvas = mainCanvasRef.current;
    const baseScale = Math.min(displayCanvas.width / sourceImage.width, displayCanvas.height / sourceImage.height);
    const finalScale = (zoom / baseScale) * (widthInPixels / displayCanvas.width);

    tempCtx.translate(tempCanvas.width / 2, tempCanvas.height / 2);
    // Also scale the offset
    const offsetScale = widthInPixels / displayCanvas.width;
    tempCtx.translate(offset.x * offsetScale, offset.y * offsetScale);
    tempCtx.scale(finalScale, finalScale);
    tempCtx.rotate(rotation * Math.PI / 180);
    tempCtx.drawImage(sourceImage, -sourceImage.width / 2, -sourceImage.height / 2, sourceImage.width, sourceImage.height);
    tempCtx.restore();

    setProgress(40);
    await new Promise(res => setTimeout(res, 50));

    const singlePhotoDataUrl = tempCanvas.toDataURL('image/png');
    const singlePhotoImage = new Image();
    singlePhotoImage.src = singlePhotoDataUrl;

    singlePhotoImage.onload = async () => {
      setProgress(60);
      await new Promise(res => setTimeout(res, 50));

      const a4WidthPx = 8.27 * DPI; // A4 dimensions in inches * DPI
      const a4HeightPx = 11.69 * DPI;
      const sheetCanvas = document.createElement('canvas');
      sheetCanvas.width = a4WidthPx;
      sheetCanvas.height = a4HeightPx;
      const sheetCtx = sheetCanvas.getContext('2d');
      if (!sheetCtx) {
        setGenerating(false);
        return;
      }
      sheetCtx.fillStyle = '#ffffff';
      sheetCtx.fillRect(0, 0, a4WidthPx, a4HeightPx);

      const margin = 0.5 * DPI; // 0.5 inch margin
      const spacing = 0.1 * DPI;
      const availableWidth = a4WidthPx - 2 * margin;
      const photosPerRow = Math.floor((availableWidth + spacing) / (widthInPixels + spacing));
      let currentX = margin;
      let currentY = margin;
      
      for (let i = 0; i < copies; i++) {
        if (currentX + widthInPixels > a4WidthPx - margin) {
          currentX = margin;
          currentY += heightInPixels + spacing;
        }
        if (currentY + heightInPixels > a4HeightPx - margin) break; // Stop if it overflows page
        
        sheetCtx.drawImage(singlePhotoImage, currentX, currentY);

        if (addCutLines) {
          sheetCtx.strokeStyle = '#cccccc';
          sheetCtx.lineWidth = 1;
          sheetCtx.strokeRect(currentX, currentY, widthInPixels, heightInPixels);
        }
        
        currentX += widthInPixels + spacing;
      }

      setProgress(90);
      await new Promise(res => setTimeout(res, 50));

      const sheetDataUrl = sheetCanvas.toDataURL('image/png');

      if (format === 'png') {
        const link = document.createElement('a');
        link.href = sheetDataUrl;
        link.download = 'passport_photos.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (format === 'pdf') {
        const pdf = new jsPDF('p', 'in', 'a4');
        pdf.addImage(sheetDataUrl, 'PNG', 0, 0, 8.27, 11.69);
        pdf.save('passport_photos.pdf');
      }

      setProgress(100);
      setTimeout(() => {
        setGenerating(false);
        setProgress(0);
      }, 500);
    };
  };

  const { displayWidth, displayHeight } = getCanvasDimensions();
  
  const minZoom = sourceImage && mainCanvasRef.current ? Math.min(mainCanvasRef.current.width / sourceImage.width, mainCanvasRef.current.height / sourceImage.height) : 0.1;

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
                Create professional passport photos in seconds. No AI, just powerful tools.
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
              <Button size="lg" variant="secondary" className="w-full" disabled>
                <Camera className="mr-2 h-5 w-5" /> Use Camera (Coming Soon)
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
          <Tabs defaultValue="crop" className="w-full">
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
                  <Button variant="outline" onClick={() => setRotation(r => r - 90)}><RotateCcw className="mr-2 h-4 w-4" />-90°</Button>
                  <Button variant="outline" onClick={() => setRotation(r => r + 90)}><RotateCw className="mr-2 h-4 w-4" />+90°</Button>
                </div>
              </div>
              <Button variant="ghost" className="w-full text-primary" onClick={resetAdjustments}>Reset Position</Button>
            </TabsContent>
            <TabsContent value="adjustments" className="px-6 space-y-6 pt-4">
              <div className="space-y-3">
                <Label htmlFor="bg-color" className="flex items-center"><Sparkles className="mr-2 h-4 w-4" />Background Color</Label>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant={bgColor === '#ffffff' ? 'default' : 'outline'} onClick={() => setBgColor('#ffffff')} className="rounded-full w-8 h-8 border-2" style={{backgroundColor: '#ffffff'}} />
                  <Button size="icon" variant={bgColor === '#e1f5fe' ? 'default' : 'outline'} onClick={() => setBgColor('#e1f5fe')} className="rounded-full w-8 h-8 border-2" style={{backgroundColor: '#e1f5fe'}} />
                  <Button size="icon" variant={bgColor === '#ffcdd2' ? 'default' : 'outline'} onClick={() => setBgColor('#ffcdd2')} className="rounded-full w-8 h-8 border-2" style={{backgroundColor: '#ffcdd2'}} />
                  <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} className="w-8 h-8 p-0 border-none rounded-full cursor-pointer" />
                </div>
              </div>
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
            </TabsContent>
            <TabsContent value="export" className="px-6 space-y-6 pt-4">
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
              <div className="space-y-3">
                <Label htmlFor="copies" className="flex items-center"><Grid className="mr-2 h-4 w-4" />Number of Copies</Label>
                <Select value={String(copies)} onValueChange={(val) => setCopies(Number(val))}>
                  <SelectTrigger id="copies">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[4, 6, 8, 12, 16, 20, 24, 30].map(num => <SelectItem key={num} value={String(num)}>{num} Copies</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                <Label htmlFor="cut-lines" className="flex flex-col gap-1">
                  <span>Add Cut Lines</span>
                  <span className="font-normal leading-snug text-muted-foreground">Add thin lines for easy cutting.</span>
                </Label>
                <Switch id="cut-lines" checked={addCutLines} onCheckedChange={setAddCutLines} />
              </div>
              
              {generating && (
                <div className="space-y-2">
                  <Label className="text-primary">Generating your sheet...</Label>
                  <Progress value={progress} className="w-full" />
                </div>
              )}

              <div className="space-y-2 pt-4">
                <Button size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => generateSheet('png')} disabled={generating}>
                  <Download className="mr-2 h-5 w-5" /> Download as PNG
                </Button>
                <Button size="lg" variant="secondary" className="w-full" onClick={() => generateSheet('pdf')} disabled={generating}>
                  <FileText className="mr-2 h-5 w-5" /> Generate PDF for Print
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Canvas Area */}
        <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 bg-muted/40 overflow-auto">
          <div className="relative" style={{ width: displayWidth, height: displayHeight }}>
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
                <Button size="icon" variant="outline" onClick={() => setZoom(z => Math.min(z + 0.1, minZoom * 5))}><ZoomIn /></Button>
                <Button size="icon" variant="outline" onClick={() => setZoom(z => Math.max(z - 0.1, minZoom))}><ZoomOut /></Button>
             </div>
          </div>
        </main>
      </div>
    </div>
  );
}
