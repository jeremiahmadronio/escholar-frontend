interface PagePlaceholderProps {
  title: string;
  description: string;
}

/** Placeholder page header and empty container for scaffolded routes. */
const PagePlaceholder = ({ title, description }: PagePlaceholderProps) => {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">{description}</p>
      </div>
      <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
        This section is scaffolded and ready for implementation.
      </div>
    </div>
  );
};

export default PagePlaceholder;
