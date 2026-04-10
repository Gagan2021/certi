"use client";

import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import DOMPurify from "isomorphic-dompurify";

interface MermaidProps {
    chart: string;
}

const Mermaid = ({ chart }: MermaidProps) => {
    const [svg, setSvg] = useState<string>("");
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        mermaid.initialize({
            startOnLoad: false,
            theme: "default",
            securityLevel: "strict", // Changed from "loose" to "strict" for better security
            fontFamily: "inherit"
        });

        const renderChart = async () => {
            try {
                const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
                const { svg: renderedSvg } = await mermaid.render(id, chart);
                
                // Sanitize SVG output to prevent XSS attacks
                const cleanSvg = DOMPurify.sanitize(renderedSvg, {
                    USE_PROFILES: { svg: true, svgFilters: true },
                    ADD_TAGS: ['foreignObject'], // Allow foreignObject for Mermaid features
                    ADD_ATTR: ['target'], // Allow target attribute for links
                });
                
                setSvg(cleanSvg);
            } catch (error) {
                console.error("Mermaid rendering failed:", error);
                // Also sanitize error message
                const errorMsg = DOMPurify.sanitize(`<div class="text-red-500 text-sm">Failed to render diagram</div>`);
                setSvg(errorMsg);
            }
        };

        if (chart) {
            renderChart();
        }
    }, [chart]);

    return (
        <div
            ref={containerRef}
            className="my-8 flex justify-center bg-white dark:bg-slate-900 p-4 rounded-lg border shadow-sm overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: svg }}
        />
    );
};

export default Mermaid;
