import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductImage } from '@/components/ProductImage';
import { cn } from '@/lib/utils';

interface ProductImageCarouselProps {
  imageUrls?: string[];
  fallbackUrl?: string | null;
  alt: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}

export const ProductImageCarousel = ({
  imageUrls,
  fallbackUrl,
  alt,
  className,
  imageClassName,
  priority = false,
}: ProductImageCarouselProps) => {
  const images = useMemo(
    () => (imageUrls?.length ? imageUrls : fallbackUrl ? [fallbackUrl] : []).filter(Boolean),
    [fallbackUrl, imageUrls]
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const hasMultipleImages = images.length > 1;

  useEffect(() => {
    setCurrentIndex(0);
  }, [images.join('|')]);

  const goToPrevious = () => {
    setCurrentIndex((index) => (index === 0 ? images.length - 1 : index - 1));
  };

  const goToNext = () => {
    setCurrentIndex((index) => (index + 1) % images.length);
  };

  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      <ProductImage
        src={images[currentIndex]}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        className="h-full w-full"
        imageClassName={cn('h-full w-full object-cover', imageClassName)}
      />

      {hasMultipleImages && (
        <>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="absolute left-2 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-background/85 shadow-sm backdrop-blur"
            onClick={goToPrevious}
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="sr-only">Previous product image</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-background/85 shadow-sm backdrop-blur"
            onClick={goToNext}
          >
            <ChevronRight className="h-4 w-4" />
            <span className="sr-only">Next product image</span>
          </Button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-background/85 px-2 py-1 shadow-sm backdrop-blur">
            {images.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  index === currentIndex ? 'bg-primary' : 'bg-muted-foreground/35'
                )}
                onClick={() => setCurrentIndex(index)}
              >
                <span className="sr-only">Show product image {index + 1}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
