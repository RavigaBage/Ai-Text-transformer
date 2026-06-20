"use client";

import Image from "next/image";

interface HeaderFunctionProps {
    label: string;
}

export default function HeaderFunction({ label }: HeaderFunctionProps) {
    const getImage = (value: string) => {
        switch (value.toLowerCase()) {
            case "library":
                return "/images/Library_header.png";

            case "search":
                return "/images/Search_header.png";

            case "ai text":
                return "/images/AI_header.png";

            case "history":
                return "/images/History_header.png";

            default:
                return "/images/Default_header.png";
        }
    };

    return (
        <div className="relative w-full">
            <Image
                src={getImage(label)}
                alt={label}
                width={1200}
                height={300}
                className="w-full h-auto rounded-lg"
                priority
            />

            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <p className="text-white text-3xl font-bold">
                    {label.toUpperCase()}
                </p>
            </div>
        </div>
    );
}