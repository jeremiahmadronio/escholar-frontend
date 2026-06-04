import escholarLogo from '../../assets/escholar_logo.png';

interface LogoProps {
  size?: 'normal' | 'large';
  inverted?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Displays the eScholar brand logo in normal or inverted styling. */
const Logo = ({
  size = 'normal',
  inverted = false,
  onClick,
  className = '',
}: LogoProps) => {
  const heightClass = size === 'large' ? 'h-[75px]' : 'h-11';

  return (
    <div
      onClick={onClick}
      className={`flex items-center ${onClick ? 'cursor-pointer' : 'cursor-default'} ${className}`}
    >
      <img
        src={escholarLogo}
        alt="eScholar"
        className={`${heightClass} w-auto max-h-full object-contain transition-all duration-300 ${
          inverted ? 'brightness-0 invert' : ''
        }`}
      />
    </div>
  );
};

export default Logo;
