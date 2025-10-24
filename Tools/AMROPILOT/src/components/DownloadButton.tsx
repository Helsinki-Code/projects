import React, { useState } from 'react';

interface DownloadButtonProps {
    elementId: string;
    fileName: string;
}

declare global {
    interface Window {
        jspdf: any;
        html2canvas: any;
    }
}

const DownloadButton: React.FC<DownloadButtonProps> = ({ elementId, fileName }) => {
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownload = async () => {
        const articleElement = document.getElementById(elementId);
        if (!articleElement) {
            console.error('Article element not found!');
            return;
        }

        // --- Step 1: Capture all geometry before any heavy processing ---
        // This prevents potential layout shifts from affecting coordinates.
        const articleRect = articleElement.getBoundingClientRect();
        const links = Array.from(articleElement.querySelectorAll('a'));
        const linkData = links.map(link => {
            return {
                href: link.getAttribute('href'),
                rect: link.getBoundingClientRect(),
            };
        }).filter(item => item.href && (item.href.startsWith('http') || item.href.startsWith('https')));

        setIsDownloading(true);

        try {
            // --- Step 2: Generate canvas from the HTML element ---
            const { jsPDF } = window.jspdf;
            const canvas = await window.html2canvas(articleElement, {
                scale: 2, // Higher scale for better quality
                useCORS: true,
                backgroundColor: '#ffffff' // White background for articles
            });

            // --- Step 3: Setup PDF and add the canvas image across multiple pages ---
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'p',
                unit: 'mm',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            // Calculate the height of the canvas image in the PDF
            const totalPdfHeight = (canvas.height * pdfWidth) / canvas.width;

            let heightLeft = totalPdfHeight;
            let position = 0;
            let pageCount = 1;

            // Add the first page
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, totalPdfHeight);
            heightLeft -= pageHeight;

            // Add subsequent pages if the content is longer than one page
            while (heightLeft > 0) {
                position -= pageHeight; // The image is shifted up for each new page
                pdf.addPage();
                pageCount++;
                pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, totalPdfHeight);
                heightLeft -= pageHeight;
            }

            // --- Step 4: Add clickable link annotations using the captured geometry ---
            const scaleFactor = pdfWidth / articleRect.width;

            linkData.forEach(linkInfo => {
                const linkRect = linkInfo.rect;

                // Position relative to the article element's top-left corner
                const relativeTop = linkRect.top - articleRect.top;
                const relativeLeft = linkRect.left - articleRect.left;

                // Convert pixel coordinates to PDF mm coordinates
                const linkX = relativeLeft * scaleFactor;
                const linkY = relativeTop * scaleFactor;
                const linkWidth = linkRect.width * scaleFactor;
                const linkHeight = linkRect.height * scaleFactor;

                // Determine which page the link falls on (1-indexed)
                const pageNum = Math.floor(linkY / pageHeight) + 1;

                if (pageNum <= pageCount) {
                    // Calculate the Y position relative to the top of its specific page.
                    // This is a more robust calculation than using the modulo operator for floats.
                    const yOnPage = linkY - ((pageNum - 1) * pageHeight);

                    // Switch to the correct page to add the link
                    pdf.setPage(pageNum);

                    // Add the invisible link annotation
                    pdf.link(linkX, yOnPage, linkWidth, linkHeight, { url: linkInfo.href! });
                }
            });

            pdf.save(`${fileName.replace(/\s+/g, '-').toLowerCase()}.pdf`);
        } catch (error) {
            console.error("Error generating PDF:", error);
            alert("Sorry, there was an error generating the PDF. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="fixed bottom-8 right-8 bg-blue-600 text-white font-bold py-3 px-5 rounded-full shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/50 transition-all duration-300 disabled:bg-gray-300 disabled:cursor-wait"
        >
            {isDownloading ? (
                <div className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Downloading...
                </div>
            ) : (
                <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                    Download PDF
                </div>
            )}
        </button>
    );
};

export default DownloadButton;