import { Link } from "lucide-react";
import "./Founders.css";

const founders = [

  {
    name: "TatiKonda Vinay",
    role: "Production and Compliance Management",
    image: "/assets/vinay.jpg",
  },
  {
    name: "Palancha Nitin Kumar",
    role: "Supply chain and Finance Management",
    image: "/assets/nitin.jpeg"
  },
  {
    name: "Vatte Abhiram Reddy",
    role: "Client Acquisition and Marketing",
    image: "/assets/abhi.jpeg",
  },

];

export default function Founders() {
  return (
    <section id="founders" className="section founders">
      <div className="section-heading reveal">
        <p className="eyebrow">05 / The people</p>
        <h2>Meet the minds<br />behind the wave.</h2>
        <p className="placeholder-note">Founder names, roles and portraits are placeholders.</p>
      </div>
      <div className="founder-grid">
        {founders.map((founder, index) => (
          <article className="founder-card reveal" key={index}>
            <img src={founder.image} alt={`${founder.name} — ${founder.role}`} />
            <div className="founder-overlay">
              <span>0{index + 1}</span>
              <h3>{founder.name}</h3>
              <p>{founder.role}</p>
              <a href="#contact" aria-label={`Contact ${founder.name}`}><Link size={19} /></a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

