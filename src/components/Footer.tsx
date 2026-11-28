import { MessageCircle } from "lucide-react";
import BrandMark from "./BrandMark";
import InstagramIcon from "./InstagramIcon";
import { NAV_ITEMS } from "../constants/navigation";
import "./Footer.css";

export default function Footer({
  onNavigate,
}: {
  onNavigate?: (to: string) => void;
}) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <footer className="footer">
      <div className="footer-main">
        <div><BrandMark light onNavigate={onNavigate} /><p>Pure water.<br />Loud presence.</p></div>
        <nav aria-label="Footer navigation">
          {NAV_ITEMS.map(([label, id]) => {
            const href = id === "home" ? "/" : `/${id}`;
            return (
              <a key={id} href={href} onClick={(e) => handleLink(e, href)}>
                {label}
              </a>
            );
          })}
        </nav>
        <div className="footer-contact">
          <p>Say hello</p>
          <a href="mailto:hydh2o.info@gmail.com">hydh2o.info@gmail.com</a>
          <div>
            <a
              href="https://www.instagram.com/hydh2o?dlrf=MTY4aWtkOGVxZm5lMQ=="
              target="_blank"
              rel="noreferrer"
              aria-label="HYDH₂O Instagram"
            >
              <InstagramIcon size={20} />
            </a>
            <a
              href="https://wa.me/919100356490"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp HYDH₂O"
            >
              <MessageCircle />
            </a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2025 HYDH₂O</span>
        <div>
          <a href="/" onClick={(e) => handleLink(e, "/")}>Privacy</a>
          <a href="/" onClick={(e) => handleLink(e, "/")}>Terms</a>
          <a href="/" onClick={(e) => handleLink(e, "/")}>Accessibility</a>
        </div>
        <span>Made to make waves.</span>
      </div>
    </footer>
  );
}

