import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Keyboard } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

interface ImageSliderModalProps {
  isOpen: boolean;
  onClose: () => void;
  attachments: string[];
  initialSlide?: number;
}

const navButton =
  "absolute z-10 border-2 border-black bg-zinc-100 p-2 text-black shadow-[3px_3px_0_0_#ea580c] hover:bg-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300";

export const ImageSliderModal: React.FC<ImageSliderModalProps> = ({
  isOpen,
  onClose,
  attachments,
  initialSlide = 0,
}) => {
  // Close on Escape while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (
    typeof window === "undefined" ||
    !attachments ||
    attachments.length === 0
  ) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-200 motion-reduce:transition-none ${
        isOpen ? "visible bg-black/90" : "invisible bg-transparent"
      }`}
      onClick={onClose}
    >
      <div
        className={`relative mx-4 h-full max-h-[90vh] w-full max-w-6xl transition-opacity duration-200 motion-reduce:transition-none ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`${navButton} right-4 top-4`}
        >
          <X size={24} strokeWidth={3} />
        </button>

        {/* Counter */}
        {attachments.length > 1 && (
          <div className="absolute left-4 top-4 z-10 border-2 border-black bg-yellow-300 px-3 py-0.5 text-sm font-bold text-black">
            <span id="current-slide">1</span> / {attachments.length}
          </div>
        )}

        {/* Swiper Slider */}
        <Swiper
          modules={[Navigation, Pagination, Keyboard]}
          navigation={{
            nextEl: ".swiper-button-next-custom",
            prevEl: ".swiper-button-prev-custom",
          }}
          pagination={{
            el: ".swiper-pagination-custom",
            clickable: true,
            bulletClass: "swiper-pagination-bullet-custom",
            bulletActiveClass: "swiper-pagination-bullet-active-custom",
          }}
          keyboard={{
            enabled: true,
            onlyInViewport: false,
          }}
          initialSlide={initialSlide}
          spaceBetween={0}
          slidesPerView={1}
          loop={attachments.length > 1}
          className="w-full h-full"
          onSlideChange={(swiper) => {
            const currentSlideElement =
              document.getElementById("current-slide");
            if (currentSlideElement) {
              currentSlideElement.textContent = (
                swiper.realIndex + 1
              ).toString();
            }
          }}
        >
          {attachments.map((attachment, index) => (
            <SwiperSlide
              key={index}
              className="flex items-center justify-center"
            >
              <div className="w-full h-full flex items-center justify-center">
                <img
                  src={attachment}
                  alt={`Attachment ${index + 1}`}
                  className="max-w-full max-h-full object-contain"
                  draggable={false}
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Custom Navigation Buttons */}
        {attachments.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              className={`swiper-button-prev-custom ${navButton} left-4 top-1/2 -translate-y-1/2`}
            >
              <ChevronLeft size={24} strokeWidth={3} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              className={`swiper-button-next-custom ${navButton} right-4 top-1/2 -translate-y-1/2`}
            >
              <ChevronRight size={24} strokeWidth={3} />
            </button>
          </>
        )}

        {/* Custom Pagination */}
        {attachments.length > 1 && (
          <div className="swiper-pagination-custom absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-2"></div>
        )}

        {/* Swiper creates the bullets itself, so these rules must be global. */}
        <style jsx global>{`
          .swiper-pagination-bullet-custom {
            width: 12px;
            height: 12px;
            background-color: #52525b;
            border: 2px solid #000;
            cursor: pointer;
          }
          .swiper-pagination-bullet-custom:hover {
            background-color: #e4e4e7;
          }
          .swiper-pagination-bullet-active-custom {
            background-color: #fde047;
          }
        `}</style>
      </div>
    </div>,
    document.body
  );
};
