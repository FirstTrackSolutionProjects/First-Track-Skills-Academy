import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FaBullseye, FaLightbulb, FaHandshake, FaArrowRight, FaExpand, FaTimes } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const trainerProfiles = [
  { name: "Aditya Kumar", photo: "/images/team/aditya-kumar.jpg", focus: "Lead Full Stack Developer & Trainer", bio: "Leads full stack development work while helping learners connect frontend and backend concepts through practical examples, clear guidance and hands-on projects." },
  { name: "Souparna Paul", photo: "/images/team/souparna-paul.jpg", focus: "Senior Full Stack Developer", bio: "Brings a broad full stack perspective to building web applications, connecting user-focused interfaces with reliable backend services and thoughtful problem-solving." },
  { name: "N. Sovna Nayak", photo: "/images/team/n-sovna-nayak.jpg", focus: "Backend Developer", bio: "Focuses on the server-side foundations of applications, including APIs, data flows and dependable features that support smooth user experiences." },
  { name: "Pratibha Chaurasiya", photo: "/images/team/pratibha-chaurasiya.jpg", focus: "Full Stack Developer", bio: "Takes features from idea to production, connecting polished frontend experiences with dependable backend services. She contributes across development, deployment and release workflows to help deliver reliable applications that are ready for real users." },
  { name: "Sheetal Moharana", photo: "/images/team/sheetal-moharana.jpg", focus: "React Developer", bio: "Builds responsive, reusable interfaces with React, focusing on clear interactions and polished experiences across screen sizes." },
];

const founderProfile = {
  name: "Tejash Parekh",
  photo: "/images/team/tejash-parekh.jpeg",
  focus: "Founder & CEO",
  bio: "He started First Track Skills Academy with one clear goal: to take people from knowing about technology to confidently using it. He guides the academyâ€™s focus on practical training, guided projects and career growth, bringing learners, trainers and industry needs together.",
};

const internProfiles = [
  { name: "Pravesh Yadav", photo: "/images/team/pravesh-yadav.jpg", focus: "Full Stack Developer Intern", bio: "Works across frontend and backend, learning how complete web applications come to life." },
  { name: "Swaraj Basu", photo: "/images/team/swaraj-basu.jpg", focus: "Full Stack Developer Intern", bio: "Turns requirements into working features, from the screen users see to the server behind it." },
  { name: "Aniket Kumar", focus: "Full Stack Developer Intern", bio: "Builds end-to-end experience by connecting user interfaces with backend services as part of the team." },
  { name: "Adya Ananya Mishra", photo: "/images/team/ananya.jpg", focus: "Former Full Stack Developer Â· Alumni", bio: "Contributed to full stack projects across frontend interfaces and backend services, helping bring complete application features from idea to delivery." },
];

const pillars = [
  { Icon: FaBullseye, title: "Our Mission", text: "To empower students and professionals with practical knowledge, technical expertise and real-world experience through industry-focused learning." },
  { Icon: FaLightbulb, title: "Our Approach", text: "Expert-led classes, live industry projects, internships, modern tools and hands-on practice to create job-ready professionals." },
  { Icon: FaHandshake, title: "Our Commitment", text: "Affordable, flexible and career-focused education with continuous mentorship, internship opportunities and dedicated placement support." },
];

const initials = (name) => name.split(" ").map((part) => part[0]).join("").slice(0, 2);

const Photo = ({ member, className }) =>
  member.photo ? (
    <img src={member.photo} alt={member.name} className={`${className} object-cover object-top`} />
  ) : (
    <div className={`${className} flex items-center justify-center bg-slate-900 text-6xl font-black text-orange-400`}>
      {initials(member.name)}
    </div>
  );

const TeamMemberCard = ({ member, onZoom }) => (
  <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-lg transition duration-300 hover:-translate-y-2 hover:shadow-2xl">
    <button
      type="button"
      onClick={() => onZoom(member)}
      aria-label={`View ${member.name}'s photo`}
      className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-orange-500"
    >
      <Photo member={member} className="h-full w-full transition duration-500 group-hover:scale-105" />
      <span className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow">
        <FaExpand />
      </span>
    </button>
    <div className="flex-1 border-t-4 border-orange-500 p-6">
      <h4 className="text-xl font-black text-slate-900">{member.name}</h4>
      <p className="mt-1 text-sm font-bold text-orange-600">{member.focus}</p>
      <p className="mt-3 text-sm leading-7 text-slate-600">{member.bio}</p>
    </div>
  </article>
);

const TeamGroup = ({ title, text, members, onZoom }) => (
  <div className="mt-20">
    <div className="mb-8 text-center">
      <h3 className="text-3xl font-black text-slate-900">{title}</h3>
      <div className="mx-auto mt-3 h-1.5 w-16 rounded-full bg-orange-500" />
      <p className="mx-auto mt-3 max-w-xl text-slate-600">{text}</p>
    </div>
    <div className="mx-auto grid max-w-sm gap-7 sm:max-w-none sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member) => <TeamMemberCard key={member.name} member={member} onZoom={onZoom} />)}
    </div>
  </div>
);

const About = () => {
  const navigate = useNavigate();
  const [zoomed, setZoomed] = useState(null);

  useEffect(() => {
    if (!zoomed) return;
    const close = (e) => e.key === "Escape" && setZoomed(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [zoomed]);

  return (
    <section className="bg-[#FFF8F0] py-24">
      <div className="mx-auto max-w-7xl px-6">
        {/* Intro */}
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-orange-100 px-5 py-2 font-semibold text-orange-600">
              About First Track Skills Academy
            </span>
            <h2 className="mt-6 text-4xl font-black leading-tight text-slate-900 sm:text-6xl">
              Empowering careers with <span className="text-orange-500">industry-ready skills</span>
            </h2>
            <p className="mt-6 text-lg leading-8 text-slate-600">
              First Track Skills Academy is the official education and training platform owned and operated by{" "}
              <strong className="text-slate-900">First Track Solution Technologies Pvt. Ltd.</strong> We are dedicated to bridging the gap between academic learning and industry expectations through practical, career-focused education.
            </p>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              We provide industry-oriented certification courses, live projects, internships, expert mentorship and placement assistance across multiple technology domains.
            </p>
          </div>

          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1000"
              alt="Students learning together"
              className="h-[420px] w-full rounded-[35px] object-cover shadow-2xl sm:h-[560px]"
            />
            <div className="absolute left-4 top-6 rounded-3xl bg-white px-7 py-5 shadow-xl lg:-left-8">
              <p className="text-3xl font-black text-orange-500">Live</p>
              <p className="text-slate-600">Project-based learning</p>
            </div>
            <div className="absolute bottom-6 right-4 rounded-3xl bg-orange-500 px-7 py-5 text-slate-900 shadow-xl lg:-right-4">
              <p className="text-3xl font-black">95%</p>
              <p className="font-semibold">Career-focused training</p>
            </div>
          </div>
        </div>

        {/* Mission, approach, commitment */}
        <div className="mt-20 grid gap-6 md:grid-cols-3">
          {pillars.map(({ Icon, title, text }) => (
            <div key={title} className="rounded-3xl bg-white p-7 shadow-lg transition hover:-translate-y-2 hover:shadow-2xl">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-2xl text-slate-900"><Icon /></span>
              <h3 className="mt-5 text-xl font-black text-slate-900">{title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{text}</p>
            </div>
          ))}
        </div>

        {/* Team */}
        <section className="mt-24" aria-labelledby="team-heading">
          <div className="mx-auto max-w-3xl text-center">
            <h2 id="team-heading" className="text-4xl font-black text-slate-900 sm:text-6xl">
              Meet our <span className="text-orange-500">team</span>
            </h2>
            <p className="mt-4 text-lg text-slate-600">The people who make practical learning personal, supportive and connected to real work.</p>
          </div>

          {/* Founder */}
          <div className="relative mt-12 grid overflow-hidden rounded-[2rem] bg-slate-900 text-white shadow-2xl md:grid-cols-5">
            <button
              type="button"
              onClick={() => setZoomed(founderProfile)}
              aria-label={`View ${founderProfile.name}'s photo`}
              className="relative block w-full cursor-zoom-in self-center md:col-span-2"
            >
              <img src={founderProfile.photo} alt={founderProfile.name} className="block h-auto w-full" />
              <span className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900"><FaExpand /></span>
            </button>
            <div className="flex flex-col justify-center p-7 sm:p-12 md:col-span-3">
              <p className="font-bold text-orange-400">{founderProfile.focus}</p>
              <h3 className="mt-2 text-3xl font-black sm:text-5xl">{founderProfile.name}</h3>
              <div className="mt-5 h-1.5 w-16 rounded-full bg-orange-500" />
              <p className="mt-5 text-lg leading-8 text-slate-300">{founderProfile.bio}</p>
            </div>
          </div>

          <TeamGroup title="Our Trainers" text="Guiding every learner with instruction, practice and encouragement." members={trainerProfiles} onZoom={setZoomed} />
          <TeamGroup title="Our Interns" text="Developers growing their skills on end-to-end application work." members={internProfiles} onZoom={setZoomed} />

          <div className="mt-16 text-center">
            <button type="button" onClick={() => navigate("/courses")} className="inline-flex items-center gap-3 rounded-full bg-orange-500 px-9 py-4 font-black text-slate-900 shadow-lg transition hover:bg-orange-400">
              Explore Programs <FaArrowRight />
            </button>
          </div>
        </section>
      </div>

      {/* Badi photo */}
      {zoomed && createPortal(
        <div role="dialog" aria-modal="true" aria-label={zoomed.name} onClick={() => setZoomed(null)} className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4">
          <button type="button" autoFocus aria-label="Close photo" onClick={() => setZoomed(null)} className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-900 hover:bg-orange-500">
            <FaTimes />
          </button>
          <figure onClick={(e) => e.stopPropagation()} className="w-full max-w-lg overflow-hidden rounded-3xl bg-white">
            {zoomed.photo ? (
              <img src={zoomed.photo} alt={zoomed.name} className="max-h-[72vh] w-full bg-slate-900 object-contain" />
            ) : (
              <Photo member={zoomed} className="h-80 w-full" />
            )}
            <figcaption className="p-5 text-center">
              <p className="text-2xl font-black text-slate-900">{zoomed.name}</p>
              <p className="font-bold text-orange-600">{zoomed.focus}</p>
            </figcaption>
          </figure>
        </div>,
        document.body
      )}
    </section>
  );
};

export default About;
