import type { Metadata } from "next";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Contact" };

const links = [
    {
        name: "LinkedIn",
        href: "https://www.linkedin.com/in/rahul-gogra-ba4135203/",
        icon: FaLinkedin,
        text: "Work and collaboration",
    },
    {
        name: "GitHub",
        href: "https://github.com/RahulGogra/neuraldoodle/issues",
        icon: FaGithub,
        text: "Bugs and feature requests",
    },
    { name: "X", href: "https://x.com/Rahulgogra", icon: FaXTwitter, text: "Anything else" },
];

export default function Contact() {
    return (
        <Page title="Get in touch">
            <ul className="mx-auto grid max-w-3xl gap-6 px-4 sm:grid-cols-3">
                {links.map(({ name, href, icon: Icon, text }) => (
                    <li key={name}>
                        <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-full flex-col items-center rounded-lg border border-[#9ACBD0] bg-white p-6 text-center text-[#006A71] shadow transition-shadow hover:shadow-lg"
                        >
                            <Icon size={40} aria-hidden />
                            <span className="mt-3 text-lg font-semibold">{name}</span>
                            <span className="text-sm text-gray-600">{text}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </Page>
    );
}
