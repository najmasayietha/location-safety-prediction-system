import React, { useState } from "react";
import { FaChevronDown } from "react-icons/fa";
import "./FAQ.css";

function FAQ() {
  const [activeIndex, setActiveIndex] = useState(null);

  const toggle = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  const faqs = [
  {
    question: "What does this app do?",
    answer:
      "This application helps you understand how safe a particular location is before you visit it. It uses AI-based analysis along with past incident data and user reports to generate a safety score. This allows you to make better decisions about traveling, living, or visiting new places. The goal of the app is to improve personal safety and awareness in real-time.",
  },
  {
    question: "How does the SOS feature work?",
    answer:
      "The SOS feature is designed for emergency situations. When you press the SOS button, your current live location is captured using GPS and immediately sent to your registered emergency contacts. This helps your guardians or trusted people know exactly where you are and respond quickly. It is a fast and reliable way to ask for help when you feel unsafe.",
  },
  {
    question: "Is my personal data safe?",
    answer:
      "Yes, your personal data is handled securely. The application only uses your information for essential features like login, safety prediction, and sending alerts. Your location is shared only when you trigger the SOS feature. We do not misuse or expose your data, ensuring your privacy and security are always maintained.",
  },
  {
    question: "How does the app predict whether a place is safe or not?",
    answer:
      "The app uses an AI-based model that analyzes multiple factors such as past crime data, user-reported incidents, and location patterns. Based on this information, it calculates a safety score for each location. The system continuously improves as more data is added, making predictions more accurate over time. This helps users get reliable safety insights before making decisions.",
  },
  {
    question: "Do I need internet access to use this app?",
    answer:
      "Yes, an internet connection is required for most features of the app. The AI prediction system, location data, and SOS alert functionality all depend on real-time data processing. Without internet access, some features may not work properly, especially those that involve live updates or communication with your emergency contacts.",
  },
];

  return (
    <div className="faq-container">
      <h1 className="faq-title">Frequently Asked Questions</h1>

      <div className="faq-wrapper">
        {faqs.map((item, index) => (
          <div
            key={index}
            className={`faq-item ${
              activeIndex === index ? "active" : ""
            }`}
          >
            <div
              className="faq-question"
              onClick={() => toggle(index)}
            >
              <span>{item.question}</span>

              <FaChevronDown
                className={`icon ${
                  activeIndex === index ? "rotate" : ""
                }`}
              />
            </div>

            <div
              className="faq-answer"
              style={{
                maxHeight: activeIndex === index ? "200px" : "0px",
              }}
            >
              <p>{item.answer}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default FAQ;