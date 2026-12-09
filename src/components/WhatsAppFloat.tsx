import { useLocation } from 'react-router-dom';
import { useStore, getWhatsAppUrl } from '../data/store';

interface WhatsAppFloatProps {
  hidden?: boolean;
}

export function WhatsAppFloat({ hidden = false }: WhatsAppFloatProps) {
  const location = useLocation();
  const { siteContent } = useStore();
  const hasMobileBottomBar = location.pathname.startsWith('/product/');
  const whatsappUrl = getWhatsAppUrl(siteContent.contactInfo.whatsappNumber);

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={`group fixed z-40 inline-flex items-center justify-center rounded-full bg-[#14834B] hover:bg-[#0F6B3D] active:scale-95 text-white shadow-lg shadow-ink/20 min-w-[52px] min-h-[52px] lg:min-w-[56px] lg:min-h-[56px] px-3.5 lg:px-4 transition-all duration-300 motion-reduce:transition-none motion-reduce:transform-none right-[max(1rem,calc(0.75rem+env(safe-area-inset-right,0px)))] lg:right-7 lg:bottom-7 ${
        hasMobileBottomBar
          ? 'bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))]'
          : 'bottom-[max(1.25rem,calc(1rem+env(safe-area-inset-bottom,0px)))]'
      } ${hidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        className="w-6 h-6 lg:w-7 lg:h-7 shrink-0 fill-current"
      >
        <path d="M12.031 2C6.508 2 2.023 6.485 2.023 12.007c0 1.766.461 3.49 1.337 5.01L2 22l5.122-1.343a9.97 9.97 0 0 0 4.906 1.288h.004c5.522 0 10.007-4.485 10.007-10.007A9.946 9.946 0 0 0 19.108 4.93 9.948 9.948 0 0 0 12.031 2Zm0 18.255h-.003a8.288 8.288 0 0 1-4.225-1.157l-.303-.18-3.14.823.838-3.06-.197-.314a8.273 8.273 0 0 1-1.27-4.36c0-4.549 3.702-8.25 8.254-8.25a8.2 8.2 0 0 1 5.836 2.419 8.198 8.198 0 0 1 2.416 5.838c0 4.55-3.703 8.241-8.206 8.241Zm4.527-6.18c-.248-.124-1.468-.724-1.695-.807-.228-.083-.393-.124-.558.124-.166.248-.641.807-.786.972-.145.166-.29.186-.538.062-.248-.124-1.047-.386-1.995-1.231-.737-.658-1.235-1.47-1.38-1.718-.145-.248-.015-.382.109-.506.112-.111.248-.29.372-.434.124-.145.166-.249.248-.414.083-.166.042-.31-.02-.435-.063-.124-.559-1.345-.766-1.842-.201-.483-.406-.418-.558-.426l-.476-.008c-.166 0-.434.062-.662.31-.227.249-.869.849-.869 2.07 0 1.221.89 2.401 1.014 2.567.124.165 1.751 2.673 4.242 3.749.593.256 1.055.409 1.416.523.595.189 1.136.162 1.564.098.477-.071 1.468-.6 1.675-1.18.207-.579.207-1.076.145-1.18-.062-.103-.228-.165-.476-.289Z" />
      </svg>
      <span className="hidden lg:inline-block max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium tracking-[0.08em] uppercase opacity-0 transition-all duration-300 motion-reduce:transition-none group-hover:max-w-[160px] group-hover:ml-2.5 group-hover:opacity-100 group-focus-visible:max-w-[160px] group-focus-visible:ml-2.5 group-focus-visible:opacity-100">
        Chat on WhatsApp
      </span>
    </a>
  );
}
