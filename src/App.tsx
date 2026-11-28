import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useMemo, useState } from "react";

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

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname : "/"
  );

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const routeSeo: Record<string, { title: string; description: string; canonicalPath: string }> = {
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
      "/feedback": {
        title: "Customer Feedback & Reviews | HYDH₂O",
        description: "Share your experience and read verified community reviews for HYDH₂O Pure Water in Pure Glass.",
        canonicalPath: "/feedback",
      },
    };
    const meta = routeSeo[currentPath] ?? {
      title: "HYDH₂O | Pure Water in Pure Glass — Zero Microplastics",
      description: "HYDH₂O crafts pure mineral-balanced water in reusable sculpted glass bottles (Curve & Column 500ml/750ml). Zero microplastics and circular sustainability for hospitality, fine dining, and events.",
      canonicalPath: "/",
    };
    const canonicalUrl = `https://hydh2o.com${meta.canonicalPath}`;
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", meta.description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", meta.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", meta.description);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonicalUrl);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", meta.title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", meta.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonicalUrl);
  }, [currentPath]);

  useEffect(() => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [currentPath]);

  const navigate = (to: string) => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    if (to.startsWith("/#") || to.startsWith("#")) {
      const id = to.replace("/#", "").replace("#", "");
      if (currentPath !== "/") {
        window.history.pushState({}, "", `/#${id}`);
        setCurrentPath("/");
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        }, 80);
      } else {
        window.history.pushState({}, "", `/#${id}`);
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    if (to === currentPath) {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      return;
    }
    window.history.pushState({}, "", to);
    setCurrentPath(to);
  };

  useEffect(() => {
    if (currentPath !== "/") return;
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
  }, [currentPath]);

  const progress = useMemo(() => <div className="page-progress" aria-hidden="true" />, []);

  if (currentPath === "/why-hydh2o" || currentPath === "/why-hydh20") {
    return (
      <>
        {progress}
        <Header onNavigate={navigate} />
        <main><WhyHydh2oPage onNavigate={navigate} /></main>
        <Footer />
      </>
    );
  }

  if (currentPath === "/feedback") {
    return (
      <>
        {progress}
        <Header onNavigate={navigate} />
        <main><Feedback /></main>
        <Footer />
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
      <Footer />
    </>
  );
}
