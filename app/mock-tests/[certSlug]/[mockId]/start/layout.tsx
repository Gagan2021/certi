// Exam mode layout - No navbar, no footer, full screen
export default function ExamModeLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="h-screen overflow-hidden">
            {children}
        </div>
    );
}
