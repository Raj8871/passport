
export type CanvasFilter = {
    brightness: number;
    contrast: number;
    saturate: number;
    sharpness: number;
    grayscale: number;
    sepia: number;
  };
  
  export type FillerPhotoPlacement = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  
  export type SavedPhotoSettings = {
    zoom: number;
    rotation: number;
    offset: { x: number; y: number };
    filters: CanvasFilter;
    bgColor: string;
    standardName: string;
    copies: number;
    addCutLines: boolean;
    pageMargin: number;
    photoSpacing: number;
    outputFormat: 'png' | 'jpeg';
    jpegQuality: number;
    addFillerPhotos: boolean;
    fillerPhotoCount: number;
    fillerPhotoPlacement: FillerPhotoPlacement;
    addPhotoBorder: boolean;
    photoBorderWidth: number;
    photoBorderColor: string;
    pageBgColor: string;
    addWatermark: boolean;
    watermarkText: string;
    watermarkOpacity: number;
    watermarkSize: number;
  };
  
  export type SavedPhoto = {
    id: string;
    date: string;
    thumbnail: string;
    originalImageSrc: string;
    settings: SavedPhotoSettings;
    sheetDataUrl: string;
    fileType: 'png' | 'pdf';
    fileName: string;
  };
  
