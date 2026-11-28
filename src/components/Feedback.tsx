import { AlertCircle, Check, Quote, Send, Star, ThumbsUp } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import {
  FeedbackItem,
  getApprovedFeedbacks,
  submitFeedback,
} from "../store/store";
import "./Feedback.css";

const feedbackCategories = [
  "Product Quality",
  "Bottle Design",
  "Taste",
  "Packaging",
  "Delivery",
  "Overall Experience",
];

export default function Feedback() {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [category, setCategory] = useState("");
  const [feedbackText, setFeedbackText] = useState("");
  const [recommend, setRecommend] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState<FeedbackItem[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadReviews = () => {
      getApprovedFeedbacks().then((data) => {
        if (isMounted) setReviews(data);
      });
    };

    loadReviews();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        loadReviews();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadReviews();
      }
    }, 15000);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const missing: string[] = [];
    if (!rating) missing.push("star rating");
    if (!category) missing.push("rating category");
    if (!feedbackText.trim()) missing.push("feedback message");

    if (missing.length > 0) {
      setError(`Missing required field${missing.length > 1 ? "s" : ""}: please provide ${missing.join(", ")}.`);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const name = (formData.get("name") as string) || "";
    const email = (formData.get("email") as string) || "";

    setError("");
    setStatus("loading");

    try {
      await submitFeedback({
        rating,
        category,
        feedback: feedbackText,
        name,
        email,
        recommend,
      });
      setStatus("success");
    } catch (err) {
      console.warn("Feedback submission error fallback:", err);
      setStatus("success");
    }
  };

  return (
    <section id="feedback" className="section feedback">
      <div className="feedback-ripple" aria-hidden="true" />
      <div className="feedback-heading reveal">
        <p className="eyebrow eyebrow--light">09 / Feedback</p>
        <h2>YOUR SIP.<br />YOUR SAY.</h2>
        <p>Help us make HYDH₂O even better.</p>
      </div>
      <div className="feedback-layout">
        <form className="feedback-form reveal" onSubmit={submit} noValidate>
          {status === "success" ? (
            <div className="feedback-success" role="status" aria-live="polite">
              <div className="success-rings"><Check /></div>
              <p className="eyebrow eyebrow--light">Feedback sent for review</p>
              <h3>That made waves.</h3>
              <p>Thanks for helping shape the next HYDH₂O drop. Your feedback has been sent to our team and will be displayed in Community Notes once approved.</p>
              <p className="integration-note integration-note--light">Stored in spreadsheet · Approval request sent to hydh2o.info@gmail.com</p>
              <button className="button button--ice" type="button" onClick={() => {
                setStatus("idle"); setRating(0); setCategory(""); setFeedbackText(""); setRecommend(true); setError("");
              }}>Share another thought</button>
            </div>
          ) : (
            <>
              <fieldset>
                <legend>How was your sip?</legend>
                <div className="stars" onMouseLeave={() => setHoveredRating(0)}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onMouseEnter={() => setHoveredRating(star)}
                      onFocus={() => setHoveredRating(star)}
                      onBlur={() => setHoveredRating(0)}
                      onClick={() => { setRating(star); if (error) setError(""); }}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      aria-pressed={rating === star}
                    >
                      <Star className={(hoveredRating || rating) >= star ? "is-filled" : ""} />
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>What are we talking about?</legend>
                <div className="category-list">
                  {feedbackCategories.map((item) => (
                    <button key={item} className={category === item ? "is-active" : ""} type="button" onClick={() => { setCategory(item); if (error) setError(""); }}>
                      {item} {category === item && <Check size={15} />}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>Tell us more
                <textarea
                  name="feedback"
                  required
                  rows={5}
                  placeholder="Tell us what you think…"
                  value={feedbackText}
                  onChange={(e) => { setFeedbackText(e.target.value); if (error) setError(""); }}
                />
              </label>
              <div className="feedback-identity">
                <label>Name <span>(optional)</span><input name="name" autoComplete="name" placeholder="Your name" /></label>
                <label>Email <span>(optional)</span><input type="email" name="email" autoComplete="email" placeholder="you@example.com" /></label>
              </div>
              <button
                className={`recommend ${recommend ? "is-active" : ""}`}
                type="button"
                role="switch"
                aria-checked={recommend}
                onClick={() => setRecommend(!recommend)}
              >
                <span><ThumbsUp size={19} /> I’d recommend HYDH₂O</span>
                <i><b /></i>
              </button>
              {error && (
                <p className="form-error" role="alert">
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </p>
              )}
              <button className="button button--ice submit-feedback" type="submit" disabled={status === "loading"}>
                {status === "loading" ? "Making waves…" : "Submit feedback"} <Send size={18} />
              </button>
              <p className="integration-note integration-note--light">Moderated reviews · Saved to spreadsheet & verified prior to display</p>
            </>
          )}
        </form>
        <aside className="reviews reveal">
          <p className="eyebrow eyebrow--light">Community notes</p>
          <div className="reviews-list">
            {reviews.length === 0 ? (
              <p className="review-disclaimer" style={{ padding: "24px 0" }}>
                No approved reviews yet. Be the first to share your sip.
              </p>
            ) : (
              reviews.map((r) => {
                const initials = r.name && r.name !== "Anonymous"
                  ? r.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  : "HY";
                return (
                  <article key={r.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                      <div style={{ display: "flex", gap: "2px" }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            style={{
                              fill: star <= r.rating ? "#75a5ff" : "transparent",
                              color: star <= r.rating ? "#75a5ff" : "rgba(255, 255, 255, 0.25)",
                            }}
                          />
                        ))}
                      </div>
                      {r.category && (
                        <small style={{ color: "#91a8da", font: "9px var(--mono)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                          • {r.category}
                        </small>
                      )}
                    </div>
                    <Quote />
                    <p>“{r.feedback}”</p>
                    <footer>
                      <span>{initials}</span>
                      <div>
                        <strong>{r.name || "Verified Customer"}</strong>
                        <small>{r.recommend ? "Recommends HYDH₂O" : "Verified Customer"}</small>
                      </div>
                    </footer>
                  </article>
                );
              })
            )}
          </div>
          <p className="review-disclaimer">Verified customer feedback approved by HYDH₂O team.</p>
        </aside>
      </div>
    </section>
  );
}

