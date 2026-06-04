/** Top utility strip above the landing header with portal label and quick links. */
const TopUtilityBar = () => {
  return (
    <div className="bg-primary text-white/90 text-xs">
      <div className="max-w-[1240px] mx-auto px-6 py-1.5 flex items-center justify-between gap-4">
        <span className="font-medium tracking-wide">
          eScholar &middot; Centralized Philippine Scholarship Platform
        </span>
        <span className="hidden sm:inline text-white/75">
          eGov-Ready &middot; Data Privacy Aligned (RA 10173)
        </span>
      </div>
    </div>
  );
};

export default TopUtilityBar;
