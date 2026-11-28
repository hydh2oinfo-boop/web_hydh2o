import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Camera,
  Clock,
  MapPin,
  Maximize2,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import InstagramIcon from "./InstagramIcon";
import "./Gallery.css";

const gallery = [
  {
    src: "/assets/hydh2o-bottle-curve.png",
    alt: "HYDH₂O curved glass bottle",
    kind: "product",
  },
  {
    src: "/assets/insta_1.jpeg",
    alt: "demo photo",
    kind: "photo",
  },
  {
    src: "/assets/hydh2o-abstract-blue.png",
    alt: "Abstract cobalt water texture",
    kind: "texture",
  },
  {
    src: "/assets/insta_2.jpeg",
    alt: "demo ice photo",
    kind: "photo",
  },
  {
    src: "/assets/hydh2o-bottle-tall.png",
    alt: "HYDH₂O tall glass bottle",
    kind: "product",
  },
  {
    src: "/assets/logo_insta.PNG",
    alt: "logo",
    kind: "photo",
  },
];

type TimelineMoment = {
  date: string;
  badge: string;
  title: string;
  desc: string;
  location: string;
  image: string;
  kind?: string;
};

const TIMELINE_MOMENTS: TimelineMoment[] = [

  {
    date: "SEPTEMBER 2026",
    badge: "HOSPITALITY",
    title: "Malibu x HYDH₂O",
    desc: "750ml Column bottles presented at Malibu – Cocktail Bar & Kitchen, Hyderabad.",
    location: "Malibu – Cocktail Bar & Kitchen, Kompally, Hyderabad",
    image: "/assets/malibu.PNG",
    kind: "photo",
  },

  {
    date: "SEPTEMBER 2026",
    badge: "DINING",
    title: "LOKA x HYDH₂O",
    desc: "750ml Column bottles presented at LOKA Artisan Coffee, Hyderabad.",
    location: "LOKA Artisan Coffee, Kompally, Hyderabad, Telangana",
    image: "/assets/loka.PNG",
    kind: "photo",
  },

  {
    date: "SEPTEMBER 2026",
    badge: "DINING",
    title: "SWITCH x HYDH₂O",
    desc: "750ml Column bottles showcased at SWITCH, bringing a premium HYDH₂O experience to Madhapur, Hyderabad.",
    location: "SWITCH, Plot 65, Surya Enclave, Madhapur, Hyderabad, Telangana",
    image: "/assets/switch.PNG",
    kind: "photo",
  },

  {
    date: "OCTOBER 2026",
    badge: "DINING",
    title: "Baciami x HYDH₂O",
    desc: "750ml Column bottles presented at Baciami Speciality Coffee, Hyderabad.",
    location: "Baciami Speciality Coffee, Sainikpuri, Secunderabad, Hyderabad",
    image: "/assets/baciami.PNG",
    kind: "photo",
  },

  {
    date: "NOVEMBER 2026",
    badge: "LIFESTYLE",
    title: "Lillie’s x HYDH₂O",
    desc: "750ml Column bottles presented at Lillie’s – The Boho Cafe, Hyderabad.",
    location: "Lillie’s – The Boho Cafe, Raidurg, Hyderabad",
    image: "/assets/lillies.PNG",
    kind: "photo",
  },
];

const CATEGORIES = [
  "All",
  "HOSPITALITY",
  "DINING",
  "LIFESTYLE",
  "EVENTS",
  "SUSTAINABILITY"
];


export default function Gallery() {
  const [showTimeline, setShowTimeline] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [modalPhoto, setModalPhoto] = useState<TimelineMoment | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalPhoto(null);
      }
    };
    if (modalPhoto) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [modalPhoto]);

  const handleOpenTimeline = () => {
    setShowTimeline(true);
    setTimeout(() => {
      document.getElementById("gallery-timeline")?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const handleCloseTimeline = () => {
    document.getElementById("gallery")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      setShowTimeline(false);
    }, 350);
  };

  const filteredMoments = activeCategory === "All"
    ? TIMELINE_MOMENTS
    : TIMELINE_MOMENTS.filter((item) => item.badge === activeCategory);

  return (
    <section id="gallery" className="section gallery">
      <div className="gallery-heading reveal">
        <div>
          <p className="eyebrow eyebrow--light">06 / @hydh2o</p>
          <h2>Stay in<br />the flow.</h2>
        </div>
        <a
          className="button button--ghost"
          href="https://www.instagram.com/hydh2o?dlrf=MTY4aWtkOGVxZm5lMQ=="
          target="_blank"
          rel="noreferrer"
        >
          Follow @hydh2o <InstagramIcon size={18} />
        </a>
      </div>

      <div className="gallery-grid">
        {gallery.map((item, index) => (
          <figure className={`gallery-item gallery-item--${item.kind} reveal`} key={`${item.src}-${index}`}>
            <img src={item.src} alt={item.alt} />
            <figcaption><Camera size={18} /> @hydh2o</figcaption>
          </figure>
        ))}
      </div>

      <div className="gallery-more-bar reveal">
        <div className="gallery-more-inner">
          <p className="gallery-more-sub">Want to explore our visual journey & past moments?</p>
          {!showTimeline ? (
            <button
              type="button"
              className="button button--ice gallery-more-btn"
              onClick={handleOpenTimeline}
            >
              Go to Gallery Time Section <ArrowDown size={18} />
            </button>
          ) : (
            <button
              type="button"
              className="button button--ice gallery-more-btn"
              onClick={handleCloseTimeline}
            >
              Close Moments of Time Section <X size={18} />
            </button>
          )}
        </div>
      </div>

      {showTimeline && (
        <div id="gallery-timeline" className="gallery-timeline-section">
          <div className="timeline-top-nav">
            <div className="timeline-badge-wrap">
              <span className="timeline-tag">
                <Clock size={13} /> GALLERY TIMELINE
              </span>
              <span className="timeline-tag timeline-tag--alt">
                <Sparkles size={13} /> ARCHIVE
              </span>
            </div>
            <button
              type="button"
              className="timeline-close-pill"
              onClick={handleCloseTimeline}
              aria-label="Close timeline section"
            >
              <X size={15} /> Close Section
            </button>
          </div>

          <div className="timeline-header">
            <h3 className="timeline-title">Moments In Time</h3>
            <p className="timeline-lead">
              Hover over any photo to reveal its story. Click any image to view it full screen.
            </p>

            {TIMELINE_MOMENTS.length > 0 && (
              <div className="timeline-filters">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`timeline-filter-chip ${activeCategory === cat ? "is-active" : ""}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredMoments.length > 0 ? (
            <div className="timeline-grid timeline-grid--interactive">
              {filteredMoments.map((item, idx) => (
                <div
                  className="timeline-photo-card"
                  key={idx}
                  onClick={() => setModalPhoto(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setModalPhoto(item);
                  }}
                  aria-label={`View full photo: ${item.title}`}
                >
                  <div className={`timeline-photo-wrap timeline-photo-wrap--${item.kind}`}>
                    <img src={item.image} alt={item.title} loading="lazy" />
                    <span className="timeline-corner-badge">{item.badge}</span>
                  </div>

                  <div className="timeline-photo-hover-overlay">
                    <div className="timeline-hover-top">
                      <span className="timeline-hover-date">
                        <Calendar size={13} /> {item.date}
                      </span>
                      <span className="timeline-hover-zoom">
                        <Maximize2 size={15} /> Full View
                      </span>
                    </div>

                    <div className="timeline-hover-content">
                      <h4 className="timeline-hover-title">{item.title}</h4>
                      <p className="timeline-hover-desc">{item.desc}</p>
                      <span className="timeline-hover-loc">
                        <MapPin size={12} /> {item.location}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="timeline-empty-state">
              <div className="timeline-empty-icon">
                <Camera size={34} />
              </div>
              <h4 className="timeline-empty-title">No photos are added</h4>
              <p className="timeline-empty-desc">
                Moments are currently being curated. Check back soon or follow our official feed for live updates.
              </p>
              <a
                className="button button--ice"
                href="https://www.instagram.com/hydh2o?dlrf=MTY4aWtkOGVxZm5lMQ=="
                target="_blank"
                rel="noreferrer"
              >
                Follow on Instagram <InstagramIcon size={16} />
              </a>
            </div>
          )}

          <div className="timeline-bottom-actions">
            <button
              type="button"
              className="button button--ice"
              onClick={handleCloseTimeline}
            >
              <X size={17} /> Close Moments of Time Section
            </button>
            <button
              type="button"
              className="button button--ghost"
              onClick={handleCloseTimeline}
            >
              Gallery Top <ArrowUp size={17} />
            </button>
          </div>
        </div>
      )}

      {modalPhoto && (
        <div
          className="timeline-modal-overlay"
          onClick={() => setModalPhoto(null)}
          role="dialog"
          aria-modal="true"
          aria-label={modalPhoto.title}
        >
          <div
            className="timeline-modal-container"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="timeline-modal-close"
              onClick={() => setModalPhoto(null)}
              aria-label="Close full view"
            >
              <X size={24} />
            </button>

            <div className="timeline-modal-image-box">
              <img
                src={modalPhoto.image}
                alt={modalPhoto.title}
                className="timeline-modal-img"
              />
            </div>

            <div className="timeline-modal-caption">
              <div className="timeline-modal-meta">
                <span className="timeline-modal-tag">{modalPhoto.badge}</span>
                <span className="timeline-modal-date">
                  <Calendar size={13} /> {modalPhoto.date}
                </span>
                <span className="timeline-modal-loc">
                  <MapPin size={13} /> {modalPhoto.location}
                </span>
              </div>
              <h3 className="timeline-modal-title">{modalPhoto.title}</h3>
              <p className="timeline-modal-desc">{modalPhoto.desc}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

