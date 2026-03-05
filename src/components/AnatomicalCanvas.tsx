import { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { Eraser } from 'lucide-react';

export interface CanvasHandle {
  getBlob: () => Promise<Blob | null>;
  clear: () => void;
}

interface AnatomicalCanvasProps {
  backgroundImageUrl: string;
}

const AnatomicalCanvas = forwardRef<CanvasHandle, AnatomicalCanvasProps>(({ backgroundImageUrl }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = 400;
    canvas.height = 500;

    const context = canvas.getContext('2d');
    if (!context) return;

    context.lineCap = 'round';
    context.strokeStyle = '#ef4444'; // Clinical red for markings
    context.lineWidth = 3;
    contextRef.current = context;

    const image = new Image();
    // Intentionally omitting crossOrigin to allow local assets to draw without tainting
    image.src = backgroundImageUrl;
    image.onload = () => {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
  }, [backgroundImageUrl]);

  useImperativeHandle(ref, () => ({
    getBlob: () => {
      return new Promise((resolve) => {
        if (canvasRef.current) {
          canvasRef.current.toBlob((blob) => {
            resolve(blob);
          }, 'image/png');
        } else {
          resolve(null);
        }
      });
    },
    clear: () => {
      const canvas = canvasRef.current;
      const context = contextRef.current;
      if (canvas && context) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        const image = new Image();
        image.src = backgroundImageUrl;
        image.onload = () => {
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
        };
      }
    }
  }));

  const startDrawing = (event: React.MouseEvent | React.TouchEvent) => {
    const { offsetX, offsetY } = getCoordinates(event.nativeEvent);
    contextRef.current?.beginPath();
    contextRef.current?.moveTo(offsetX, offsetY);
    setIsDrawing(true);
  };

  const finishDrawing = () => {
    contextRef.current?.closePath();
    setIsDrawing(false);
  };

  const draw = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const { offsetX, offsetY } = getCoordinates(event.nativeEvent);
    contextRef.current?.lineTo(offsetX, offsetY);
    contextRef.current?.stroke();
  };

  const getCoordinates = (event: Event) => {
    const canvas = canvasRef.current;
    if (!canvas) return { offsetX: 0, offsetY: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;

    if (window.TouchEvent && event instanceof TouchEvent) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
      event.preventDefault(); // Prevent scrolling while drawing on mobile
    } else {
      const mouseEvent = event as unknown as MouseEvent;
      clientX = mouseEvent.clientX;
      clientY = mouseEvent.clientY;
    }

    return {
      offsetX: (clientX - rect.left) * scaleX,
      offsetY: (clientY - rect.top) * scaleY
    };
  };

  return (
    <div className="flex flex-col items-center border border-gray-200 rounded-lg p-4 bg-gray-50">
      <div className="flex justify-between w-full mb-2 items-center">
        <span className="text-xs font-semibold text-gray-500 uppercase">Spinal Charting</span>
        <button 
          type="button" 
          onClick={() => ref && typeof ref !== 'function' && ref.current?.clear()} 
          className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 transition-colors bg-white px-2 py-1 rounded border border-red-100"
        >
          <Eraser className="h-3 w-3" /> Clear Chart
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseUp={finishDrawing}
        onMouseMove={draw}
        onMouseLeave={finishDrawing}
        onTouchStart={startDrawing}
        onTouchEnd={finishDrawing}
        onTouchMove={draw}
        className="w-full max-w-[400px] bg-white border border-gray-300 rounded shadow-sm cursor-crosshair touch-none"
      />
    </div>
  );
});

export default AnatomicalCanvas;