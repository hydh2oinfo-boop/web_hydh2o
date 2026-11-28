import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useMemo, useRef, useState } from "react";

import Header from "./components/Header";
import Home from "./components/Home";
import Products from "./components/Products";
import Calculator from "./components/Calculator";
import About from "./components/About";
import Process from "./components/Process";
import CertifiedCompliant from "./components/CertifiedCompliant";
import Sustainability from "./components/Sustainability";
import Founders from "./components/Founders";
import Gallery from "./components/Gallery";
import Contact from "./components/Contact";
import Feedback from "./components/Feedback";
import WhyHydh2oPage from "./components/WhyHydh2oPage";
import Footer from "./components/Footer";

gsap.registerPlugin(ScrollTrigger);

const ROUTE_SEO: Record<string, { title: string; description: string; canonicalPath: string; sectionId?: string }> = {
  "/products": {
    title: "Glass Water Bottles — Curve & Column 500ml / 750ml | HYDH₂O",
    description: "Explore HYDH₂O Curve and Column reusable glass water bottles in 500ml and 750ml formats for fine dining, hospitality, and luxury events.",
    canonicalPath: "/products",
    sectionId: "products",
  },
  "/calculator": {
    title: "Bulk Glass Water Order & Quotation Calculator | HYDH₂O",
    description: "Estimate pricing and request instant quotations for Curve and Column reusable glass water bottles starting from 10 bottles.",
    canonicalPath: "/calculator",
    sectionId: "calculator",
  },
  "/about": {
    title: "About HYDH₂O | Crafted Purity & Sustainable Glass Craft",
    description: "Learn how HYDH₂O replaces single-use plastic water bottles with zero-microplastic mineral-balanced hydration in reusable glass.",
    canonicalPath: "/about",
    sectionId: "about",
  },
  "/why-hydh2o": {
    title: "Why HYDH₂O | Zero Microplastics & Circular Glass Hydration",
    description: "Discover why hospitality venues and events choose HYDH₂O reusable glass bottles over single-use plastic.",
    canonicalPath: "/why-hydh2o",
  },
  "/why-hydh20": {
    title: "Why HYDH₂O | Zero Microplastics & Circular Glass Hydration",
    description: "Discover why hospitality venues and events choose HYDH₂O reusable glass bottles over single-use plastic.",
    canonicalPath: "/why-hydh2o",
  },
  "/process": {
    title: "Purification & Closed-Loop Sanitizing Process | HYDH₂O",
    description: "See HYDH₂O's multi-stage mineral balancing, glass sterilization, and closed-loop bottle collection process.",
    canonicalPath: "/process",
    sectionId: "process",
  },
  "/certified": {
    title: "FSSAI & MSME Certified Water Quality Standards | HYDH₂O",
    description: "View HYDH₂O's FSSAI registration and MSME certifications ensuring pure, laboratory-tested mineral water in glass.",
    canonicalPath: "/certified",
    sectionId: "certified",
  },
  "/sustainability": {
    title: "Circular Sustainability & Zero Microplastic Impact | HYDH₂O",
    description: "Understand how HYDH₂O's refillable glass return loop cuts single-use PET bottle waste for hotels, restaurants, and events.",
    canonicalPath: "/sustainability",
    sectionId: "sustainability",
  },
  "/founders": {
    title: "Meet the Founders | HYDH₂O",
    description: "Meet the leadership team building HYDH₂O's pure water in pure glass movement in Hyderabad.",
    canonicalPath: "/founders",
    sectionId: "founders",
  },
  "/gallery": {
    title: "Venues, Events & Community Gallery | HYDH₂O",
    description: "See HYDH₂O glass bottles served across leading hospitality venues, lounges, dining tables, and events.",
    canonicalPath: "/gallery",
    sectionId: "gallery",
  },
  "/contact": {
    title: "Contact & Bulk Hydration Enquiries | HYDH₂O",
    description: "Get in touch with HYDH₂O for hospitality partnerships, custom quotes, event deliveries, or general enquiries.",
    canonicalPath: "/contact",
    sectionId: "contact",
  },
  "/feedback": {
    title: "Customer Feedback & Reviews | HYDH₂O",
    description: "Share your experience and read verified community reviews for HYDH₂O Pure Water in Pure Glass.",
    canonicalPath: "/feedback",
  },
};

function normalizePath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    typeof window !== "undefined" ? normalizePath(window.location.pathname) : "/"
  );
  const scrollBehaviorRef = useRef<ScrollBehavior>("instant");

  useEffect(() => {
    const handlePopState = () => {
      scrollBehaviorRef.current = "instant";
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const meta = ROUTE_SEO[currentPath] ?? {
      title: "HYDH₂O | Pure Water in Pure Glass — Zero Microplastics",
      description: "HYDH₂O crafts pure mineral-balanced water in reusable sculpted glass bottles (Curve & Column 500ml/750ml). Zero microplastics and circular sustainability for hospitality, fine dining, and events.",
      canonicalPath: "/",
    };
    const canonicalUrl = `https://web-hydh2o.vercel.app${meta.canonicalPath}`;
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", meta.description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", meta.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", meta.description);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonicalUrl);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", meta.title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", meta.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonicalUrl);
  }, [currentPath]);

  const isHomeLayout =
    currentPath !== "/why-hydh2o" &&
    currentPath !== "/why-hydh20" &&
    currentPath !== "/feedback";

  useEffect(() => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    const behavior = scrollBehaviorRef.current;
    scrollBehaviorRef.current = "instant";

    const sectionId = ROUTE_SEO[currentPath]?.sectionId;
    if (sectionId) {
      const timer = window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior });
        ScrollTrigger.refresh();
      }, 60);
      return () => window.clearTimeout(timer);
    }

    if (window.location.hash) {
      const hashId = window.location.hash.replace("#", "");
      const timer = window.setTimeout(() => {
        document.getElementById(hashId)?.scrollIntoView({ behavior });
      }, 60);
      return () => window.clearTimeout(timer);
    }

    if (!isHomeLayout || behavior === "instant") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
  }, [currentPath, isHomeLayout]);

  const navigate = (to: string) => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    if (to.startsWith("/#") || to.startsWith("#")) {
      const id = to.replace("/#", "").replace("#", "");
      const cleanRoute = id === "home" ? "/" : `/${id}`;
      scrollBehaviorRef.current = "smooth";
      if (!isHomeLayout || cleanRoute !== currentPath) {
        window.history.pushState({}, "", cleanRoute);
        setCurrentPath(cleanRoute);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }

    const normalized = normalizePath(to);
    if (normalized === currentPath) {
      const sectionId = ROUTE_SEO[normalized]?.sectionId;
      if (sectionId) {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }
      return;
    }

    const targetIsHomeLayout =
      normalized !== "/why-hydh2o" &&
      normalized !== "/why-hydh20" &&
      normalized !== "/feedback";
    scrollBehaviorRef.current = targetIsHomeLayout ? "smooth" : "instant";
    window.history.pushState({}, "", normalized);
    setCurrentPath(normalized);
  };

  useEffect(() => {
    if (!isHomeLayout) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((element) => {
        gsap.from(element, {
          y: 70,
          opacity: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: element, start: "top 86%", once: true },
        });
      });
      gsap.to(".bottle-3d--tall", {
        rotate: 6,
        y: 110,
        scale: 0.92,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1.2 },
      });
      gsap.to(".about-art img", {
        scale: 1.16,
        yPercent: 8,
        ease: "none",
        scrollTrigger: { trigger: ".about-art", start: "top bottom", end: "bottom top", scrub: 1 },
      });
    });
    return () => context.revert();
  }, [isHomeLayout]);

  const progress = useMemo(() => <div className="page-progress" aria-hidden="true" />, []);

  if (currentPath === "/why-hydh2o" || currentPath === "/why-hydh20") {
    return (
      <>
        {progress}
        <Header onNavigate={navigate} />
        <main><WhyHydh2oPage onNavigate={navigate} /></main>
        <Footer onNavigate={navigate} />
      </>
    );
  }

  if (currentPath === "/feedback") {
    return (
      <>
        {progress}
        <Header onNavigate={navigate} />
        <main><Feedback /></main>
        <Footer onNavigate={navigate} />
      </>
    );
  }

  return (
    <>
      {progress}
      <Header onNavigate={navigate} />
      <main>
        <Home />
        <Products />
        <Calculator />
        <About onNavigate={navigate} />
        <Process />
        <CertifiedCompliant />
        <Sustainability onNavigate={navigate} />
        <Founders />
        <Gallery />
        <Contact />
        <Feedback />
      </main>
      <Footer onNavigate={navigate} />
    </>
  );
}
