import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { getCropDrawRect, type CropPosition } from "@/lib/profilePhotoCrop";
import { Check, Loader2, Move, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const PREVIEW_SIZE = 256;
const OUTPUT_SIZE = 512;

type CropDialogProps = {
  source: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (croppedPhoto: string) => void;
};

export default function ProfilePhotoCropDialog({ source, open, onOpenChange, onConfirm }: CropDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; position: CropPosition } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState<CropPosition>({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!source || !open) return;
    setImage(null);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    const nextImage = new Image();
    nextImage.onload = () => setImage(nextImage);
    nextImage.src = source;
  }, [source, open]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const drawRect = getCropDrawRect(image.naturalWidth, image.naturalHeight, PREVIEW_SIZE, zoom, position);
    context.clearRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
    context.drawImage(image, drawRect.left, drawRect.top, drawRect.width, drawRect.height);
  }, [image, position, zoom]);

  const updatePositionFromPointer = (clientX: number, clientY: number) => {
    const start = dragStartRef.current;
    if (!start || !image) return;
    const base = getCropDrawRect(image.naturalWidth, image.naturalHeight, PREVIEW_SIZE, zoom, { x: 0, y: 0 });
    const overflowX = Math.max(1, (base.width - PREVIEW_SIZE) / 2);
    const overflowY = Math.max(1, (base.height - PREVIEW_SIZE) / 2);
    setPosition({
      x: Math.max(-1, Math.min(1, start.position.x + (clientX - start.x) / overflowX)),
      y: Math.max(-1, Math.min(1, start.position.y + (clientY - start.y) / overflowY)),
    });
  };

  const createCroppedPhoto = () => {
    if (!image) return;
    setIsProcessing(true);
    const output = document.createElement("canvas");
    output.width = OUTPUT_SIZE;
    output.height = OUTPUT_SIZE;
    const context = output.getContext("2d");
    if (!context) return;
    const drawRect = getCropDrawRect(image.naturalWidth, image.naturalHeight, OUTPUT_SIZE, zoom, position);
    context.drawImage(image, drawRect.left, drawRect.top, drawRect.width, drawRect.height);
    onConfirm(output.toDataURL("image/jpeg", 0.9));
    setIsProcessing(false);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isProcessing && onOpenChange(nextOpen)}>
      <DialogContent className="sm:max-w-md" showCloseButton={!isProcessing}>
        <DialogHeader>
          <DialogTitle>Sesuaikan foto profil</DialogTitle>
          <DialogDescription>Geser gambar dan atur zoom. Area persegi ini akan digunakan sebagai avatar Anda.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="mx-auto h-64 w-64 overflow-hidden rounded-full border-4 border-teal-100 bg-muted shadow-inner">
            {image ? (
              <canvas
                ref={canvasRef}
                width={PREVIEW_SIZE}
                height={PREVIEW_SIZE}
                className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragStartRef.current = { x: event.clientX, y: event.clientY, position };
                }}
                onPointerMove={(event) => updatePositionFromPointer(event.clientX, event.clientY)}
                onPointerUp={() => { dragStartRef.current = null; }}
                onPointerCancel={() => { dragStartRef.current = null; }}
                aria-label="Pratinjau foto profil yang dapat digeser"
              />
            ) : <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-teal-600" /></div>}
          </div>
          <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-3 py-3">
            <ZoomIn className="h-4 w-4 shrink-0 text-muted-foreground" />
            <Slider value={[zoom]} min={1} max={3} step={0.05} onValueChange={([value]) => setZoom(value ?? 1)} aria-label="Perbesar atau perkecil foto" />
          </div>
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Move className="h-3.5 w-3.5" /> Geser foto untuk menentukan fokus avatar.</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing}>Batal</Button>
          <Button type="button" onClick={createCroppedPhoto} disabled={!image || isProcessing} className="gap-2">
            {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Gunakan foto ini
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
