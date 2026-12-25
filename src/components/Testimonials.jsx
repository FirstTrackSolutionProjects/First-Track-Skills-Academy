import React from "react";
import {
  FaQuoteLeft,
  FaStar,
  FaArrowRight,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import "swiper/css";

const testimonials = [
  {
    name: "Kiran Bala Patra",
    course: "HR Intern",
    image: "/images/testimonials/kiran-bala-patra.jpg",
    completion:
      "Successfully completed an internship as an HR Intern at First Track Solution Technologies Private Limited.",
  },
  {
    name: "Sofiya Iqbal Shaikh",
    course: "Backend Developer",
    image: "/images/testimonials/sofiya-iqbal-shaikh.jpg",
    completion: "Successfully completed an internship as a Backend Developer.",
  },
  {
    name: "Mushaheeda Begum K",
    course: "HR Intern & Digital Marketing",
    image: "/images/testimonials/mushaheeda-begum-k.jpg",
    completion:
      "Successfully completed an internship in HR and Digital Marketing at First Track Solution Technologies Private Limited.",
  },
  {
    name: "Naveen Bharati",
    course: "Full Stack Developer",
    image: "/images/testimonials/naveen-bharati.jpg",
    completion: "Successfully completed an internship as a Full Stack Developer.",
  },
  {
    name: "Suchitra Das",
    course: "Frontend Developer",
    image: "/images/testimonials/suchitra-das.jpg",
    completion: "Successfully completed an internship as a Frontend Developer.",
  },
  {
    name: "Abhilipsa Upadhyaya",
    course: "HR Intern",
    image: "/images/testimonials/abhilipsa-upadhyaya.jpg",
    completion:
      "Successfully completed an internship as an HR Intern at First Track Solution Technologies Private Limited.",
  },
  {
    name: "Adya Ananya Mishra",
    course: "Full Stack Developer",
    image: "/images/team/ananya.jpg",
    completion:
      "Successfully completed the Full Stack Developer internship, gaining practical experience across frontend interfaces, backend services, and complete application workflows.",
  },
];

const Testimonials = () => {
  const navigate = useNavigate();

  return (
    <section className="py-16 md:py-24 bg-[#FFF8F0]">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">

        {/* Heading */}
        <div className="text-center">
          <span className="inline-block bg-orange-100 text-orange-600 px-5 py-2 rounded-full font-semibold">
            SUCCESS STORIES
          </span>

          <h2 className="text-3xl md:text-5xl font-bold mt-6 text-gray-900 leading-tight">
            What Our
            <span className="text-orange-500"> Students Say</span>
          </h2>

          <p className="max-w-3xl mx-auto mt-5 text-base md:text-lg text-gray-600 leading-8">
            Celebrating learners who completed internships and built practical
            experience with First Track.
          </p>
        </div>

        {/* Testimonials Slider */}
        <div className="mt-14">
          <Swiper
            modules={[Autoplay]}
            loop={true}
            grabCursor={true}
            spaceBetween={24}
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
            }}
            breakpoints={{
              0: {
                slidesPerView: 1,
              },
              640: {
                slidesPerView: 1.2,
              },
              768: {
                slidesPerView: 2,
              },
              1024: {
                slidesPerView: 3,
              },
            }}
          >
            {testimonials.map((student, index) => (
              <SwiperSlide key={student.name}>
                <div className="relative bg-white rounded-3xl border border-orange-100 p-7 shadow-md hover:shadow-xl hover:-translate-y-2 transition-all duration-300 h-full">

                  <div className="absolute top-6 right-6">
                    <FaQuoteLeft className="text-5xl text-orange-100" />
                  </div>

                  <div className="flex items-center gap-4 mb-6">
                    {student.image ? (
                      <img
                        src={student.image}
                        alt={`${student.name} photo`}
                        className="w-16 h-16 shrink-0 rounded-full border-4 border-orange-200 object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        aria-label={`${student.name} photo coming soon`}
                        className="w-16 h-16 shrink-0 rounded-full border-4 border-orange-200 bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-lg"
                      >
                        {student.name
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("")}
                      </div>
                    )}

                    <div>
                      <h4 className="font-bold text-lg text-gray-900">
                        {student.name}
                      </h4>

                      <p className="text-sm text-gray-500">
                        {student.course}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex gap-1 text-yellow-400 mb-5"
                    aria-label="5 out of 5 stars"
                  >
                    {[...Array(5)].map((_, i) => (
                      <FaStar key={i} aria-hidden="true" />
                    ))}
                  </div>

                  <p className="text-gray-600 leading-7 min-h-20">
                    {student.completion}
                  </p>

                  <div className="mt-7 inline-flex bg-orange-100 text-orange-600 px-4 py-2 rounded-full text-sm font-semibold">
                    Internship completed
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* CTA */}
        <div className="mt-16 md:mt-24 bg-gradient-to-r from-orange-500 to-orange-600 rounded-[30px] p-8 md:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 text-white shadow-xl">

          <div>
            <span className="uppercase tracking-wider text-orange-100 font-semibold">
              Join Our Community
            </span>

            <h2 className="text-2xl md:text-4xl font-bold mt-3">
              Become Our Next Success Story
            </h2>

            <p className="mt-4 text-orange-100 leading-8 max-w-2xl">
              Learn from industry experts, build real-world projects, earn
              certifications and receive complete placement assistance.
            </p>
          </div>

          <button
            onClick={() => navigate("/career")}
            className="bg-white text-orange-600 hover:bg-orange-50 px-8 py-4 rounded-xl font-bold flex items-center gap-3 transition hover:scale-105"
          >
            Enroll Now
            <FaArrowRight />
          </button>

        </div>
      </div>
    </section>
  );
};

export default Testimonials;
