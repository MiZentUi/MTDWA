import React, { useEffect, useState } from 'react';

function PropertyGallery({ images = [], title = 'Объект недвижимости' }) {
  const [active, setActive] = useState(0);
  const safeImages = images.length ? images : ['/properties/p1.jpg'];

  useEffect(() => {
    setActive(0);
  }, [images]);

  const move = (delta) => {
    setActive((current) => (current + delta + safeImages.length) % safeImages.length);
  };

  return (
    <section className="gallery" aria-label="Галерея объекта">
      <div
        className="gallery__main"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') move(1);
          if (event.key === 'ArrowLeft') move(-1);
        }}
      >
        <img
          src={safeImages[active]}
          alt={`${title} — фото ${active + 1}`}
          onError={(event) => {
            event.currentTarget.src = '/properties/p1.jpg';
          }}
        />
        <button type="button" className="gallery__arrow gallery__arrow--left" onClick={() => move(-1)} aria-label="Предыдущее фото">
          ‹
        </button>
        <button type="button" className="gallery__arrow gallery__arrow--right" onClick={() => move(1)} aria-label="Следующее фото">
          ›
        </button>
        <span className="gallery__counter">
          {active + 1} / {safeImages.length}
        </span>
      </div>
      <div className="gallery__thumbs">
        {safeImages.map((src, index) => (
          <button
            type="button"
            key={`${src}-${index}`}
            className={`gallery__thumb ${active === index ? 'is-active' : ''}`}
            onClick={() => setActive(index)}
            aria-label={`Показать фото ${index + 1}`}
          >
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </section>
  );
}

export default PropertyGallery;
