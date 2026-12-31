"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Navbar from "@/utils/navbar";

const faqs = [
    {
        question: "What is NeuralDoodle?",
        answer: "NeuralDoodle lets you train an image classifier in your browser, using your webcam or your own pictures. It is inspired by Google's Teachable Machine.",
    },
    {
        question: "What is Doodle Lab?",
        answer: "A neural network written from scratch that learns to read your drawings while you watch. You can train it on handwritten digits or on doodles you invent, and break it on purpose to see why settings matter.",
    },
    {
        question: "Do I need coding experience to use it?",
        answer: "No. Add images for each class, press Train, and test the result.",
    },
    {
        question: "Is my data stored online?",
        answer: "Your images never leave your device. If you save a model, only the numeric features extracted from your images are stored.",
    },
    {
        question: "Can I export my trained model?",
        answer: "Yes. Download it as a JSON file, then open it again on the predictions page or upload it to your library.",
    },
    {
        question: "How is the accuracy calculated?",
        answer: "Each image is classified using all the others, and the score is the share that come out right. Similar-looking images can make it optimistic, so test with new ones too.",
    },
];

export default function FAQSection() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const toggleFAQ = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <>
            <Navbar />
            <section className="bg-[#F2EFE7] py-20 px-6 pt-28 text-center min-h-screen">
                <h2 className="text-4xl font-bold text-[#006A71]">
                    Frequently Asked Questions
                </h2>
                <p className="text-gray-700 mt-4 max-w-2xl mx-auto">
                    Got questions? We’ve got answers! Here are some common
                    questions about NeuralDoodle.
                </p>

                <div className="mt-10 max-w-3xl mx-auto space-y-4">
                    {faqs.map((faq, index) => (
                        <motion.div
                            key={index}
                            className="bg-white p-5 rounded-lg shadow-md cursor-pointer"
                            onClick={() => toggleFAQ(index)}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-semibold text-[#006A71]">
                                    {faq.question}
                                </h3>
                                <motion.span
                                    animate={{
                                        rotate: openIndex === index ? 180 : 0,
                                    }}
                                    transition={{ duration: 0.3 }}
                                    className="text-[#006A71] text-2xl font-bold"
                                >
                                    {openIndex === index ? "−" : "+"}
                                </motion.span>
                            </div>
                            {openIndex === index && (
                                <motion.p
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    transition={{ duration: 0.3 }}
                                    className="text-gray-600 mt-3 text-left"
                                >
                                    {faq.answer}
                                </motion.p>
                            )}
                        </motion.div>
                    ))}
                </div>
            </section>
        </>
    );
}
