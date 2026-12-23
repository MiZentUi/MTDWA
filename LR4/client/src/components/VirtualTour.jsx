import React, { useEffect, useState } from 'react';

const ROOMS = [
  {
    id: 'living',
    label: 'Гостиная',
    x: 18,
    y: 18,
    w: 170,
    h: 110,
    text: 'Просторная гостиная с большими окнами и мягким вечерним светом.',
  },
  {
    id: 'kitchen',
    label: 'Кухня',
    x: 196,
    y: 18,
    w: 100,
    h: 110,
    text: 'Кухня с обеденной зоной, встроенной техникой и выходом в коридор.',
  },
  {
    id: 'bedroom',
    label: 'Спальня',
    x: 304,
    y: 18,
    w: 78,
    h: 110,
    text: 'Спальня с гардеробной зоной и окном во внутренний двор.',
  },
  {
    id: 'hall',
    label: 'Холл',
    x: 18,
    y: 136,
    w: 100,
    h: 106,
    text: 'Холл с местами хранения и удобным входом в каждую комнату.',
  },
  {
    id: 'bath',
    label: 'Санузел',
    x: 126,
    y: 136,
    w: 90,
    h: 106,
    text: 'Санузел с душевой, стиральной машиной и качественной сантехникой.',
  },
  {
    id: 'balcony',
    label: 'Балкон',
    x: 224,
    y: 136,
    w: 158,
    h: 106,
    text: 'Застеклённый балкон — дополнительное место для отдыха или кабинета.',
  },
];

const VirtualTour = ({ property = null, images = [], onRoomChange = null }) => {
  const [room, setRoom] = useState(ROOMS[0]);
  const [hover, setHover] = useState('');
  const [tourActive, setTourActive] = useState(false);

  const gallery = images.length ? images : property?.imageUrls || ['/properties/p1.jpg'];
  const currentIndex = Math.max(0, ROOMS.findIndex((item) => item.id === room.id));

  useEffect(() => {
    if (!tourActive) return undefined;
    const timer = setTimeout(() => {
      const next = (currentIndex + 1) % ROOMS.length;
      setRoom(ROOMS[next]);
      if (onRoomChange) onRoomChange(ROOMS[next]);
    }, 2600);
    return () => clearTimeout(timer);
  }, [tourActive, currentIndex, onRoomChange]);

  const onTourStart = () => {
    setTourActive((value) => !value);
    if (!tourActive) {
      setRoom(ROOMS[0]);
      if (onRoomChange) onRoomChange(ROOMS[0]);
    }
  };

  const onRoomSelect = (nextRoom) => {
    setTourActive(false);
    setRoom(nextRoom);
    if (onRoomChange) onRoomChange(nextRoom);
  };

  return (
    <section className="tour" aria-labelledby="tour-title">
      <div className="tour__header">
        <div>
          <span className="eyebrow">Интерактивный план</span>
          <h2 id="tour-title">VirtualTour</h2>
          <p>Нажмите на комнату или запустите автоматическую экскурсию по объекту.</p>
        </div>
        <button type="button" className={`btn ${tourActive ? 'btn--danger' : 'btn--primary'}`} onClick={onTourStart}>
          {tourActive ? 'Остановить тур' : 'Запустить тур'}
        </button>
      </div>

      <div className="tour__layout">
        <div className="tour__plan">
          <svg viewBox="0 0 400 260" role="img" aria-label="План помещений">
            <rect x="8" y="8" width="384" height="244" rx="12" className="plan-shell" />
            {ROOMS.map((item) => (
              <g
                key={item.id}
                className={`plan-room ${room.id === item.id ? 'is-active' : ''} ${hover === item.id ? 'is-hovered' : ''}`}
                onClick={() => onRoomSelect(item)}
                onMouseEnter={() => setHover(item.id)}
                onMouseLeave={() => setHover('')}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') onRoomSelect(item);
                }}
              >
                <rect x={item.x} y={item.y} width={item.w} height={item.h} rx="6" />
                <text x={item.x + item.w / 2} y={item.y + item.h / 2} textAnchor="middle" dominantBaseline="middle">
                  {item.label}
                </text>
                <circle cx={item.x + 12} cy={item.y + 12} r="3" className="plan-dot" />
              </g>
            ))}
            <path d="M18 128 H382 M118 18 V242 M196 128 V242 M304 128 V242" className="plan-lines" />
          </svg>
        </div>

        <div className="tour__scene">
          <img
            key={room.id}
            src={gallery[currentIndex % gallery.length]}
            alt={`${property?.title || 'Объект'} — ${room.label}`}
            className="tour__image"
            onError={(event) => {
              event.currentTarget.src = '/properties/p1.jpg';
            }}
          />
          <div className="tour__caption">
            <span className="badge badge--warning">{room.label}</span>
            <p>{room.text}</p>
            <small>{tourActive ? 'Автоматическая экскурсия идёт…' : 'Выберите комнату на плане'}</small>
          </div>
        </div>
      </div>
    </section>
  );
};

export default VirtualTour;
