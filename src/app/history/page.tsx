
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, Printer, Eye, Info, Download } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import type { SavedPhoto } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';


export default function HistoryPage() {
  const [history, setHistory] = useState<SavedPhoto[]>([]);
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const savedHistory = localStorage.getItem('passportPhotoHistory');
    if (savedHistory) {
        try {
            const parsedHistory = JSON.parse(savedHistory);
            // Ensure sheetDataUrl is not used for re-downloading logic
            const sanitizedHistory = parsedHistory.map((item: SavedPhoto) => ({...item, sheetDataUrl: ''}));
            setHistory(sanitizedHistory);
        } catch (error) {
            console.error("Failed to parse history from localStorage", error);
            toast({ title: "Could not load history", variant: "destructive" });
            localStorage.removeItem('passportPhotoHistory'); // Clear corrupted data
        }
    }
  }, [toast]);

  const deleteHistoryItem = (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    localStorage.setItem('passportPhotoHistory', JSON.stringify(updatedHistory));
  };

  const deleteAllHistory = () => {
    setHistory([]);
    localStorage.removeItem('passportPhotoHistory');
    setShowDeleteAllDialog(false);
  };
  
  const reprintPhoto = (item: SavedPhoto) => {
    sessionStorage.setItem('reprintData', JSON.stringify(item));
    router.push('/');
  }

  const downloadItem = (item: SavedPhoto) => {
    toast({
        title: "Reprint to Download",
        description: "To download this file again, please use the 'Edit & Re-save' feature and generate a new sheet.",
    });
  }

  return (
    <div className="flex flex-col min-h-screen bg-background font-body">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold font-headline">My Saved Photos</h1>
          {history.length > 0 && (
            <AlertDialog open={showDeleteAllDialog} onOpenChange={setShowDeleteAllDialog}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2" /> Clear All History
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete all your saved photo history. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={deleteAllHistory}>
                    Yes, delete all
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {history.length === 0 ? (
          <Card className="text-center py-20">
            <CardHeader>
                <div className="mx-auto bg-muted text-muted-foreground rounded-full p-3 w-fit">
                    <Info className="w-12 h-12" />
                </div>
              <CardTitle>No Saved Photos</CardTitle>
              <CardDescription>You haven&apos;t generated any photos yet. Once you do, they will appear here.</CardDescription>
            </CardHeader>
            <CardContent>
                <Button onClick={() => router.push('/')}>Create a Photo</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {history.map(item => (
              <Card key={item.id} className="flex flex-col">
                <CardHeader>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.thumbnail} alt="Passport photo thumbnail" className="rounded-md w-full aspect-[4/3] object-cover bg-muted" />
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">{new Date(item.date).toLocaleString()}</p>
                        <div className="flex flex-wrap gap-2 my-2">
                            <Badge variant="secondary">{item.settings.copies} copies</Badge>
                            <Badge variant="outline">{item.settings.standardName}</Badge>
                            <Badge variant="default" className="uppercase">{item.fileType}</Badge>
                        </div>
                    </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" size="icon" onClick={() => reprintPhoto(item)} title="Edit & Re-save">
                        <Eye className="h-4 w-4"/>
                    </Button>
                     <Button variant="default" size="icon" onClick={() => downloadItem(item)} title={`Download ${item.fileName}`}>
                        <Download className="h-4 w-4"/>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="icon" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                         <AlertDialogHeader>
                            <AlertDialogTitle>Delete this item?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete this saved photo? This cannot be undone.
                            </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteHistoryItem(item.id)}>
                                Delete
                            </AlertDialogAction>
                         </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

    