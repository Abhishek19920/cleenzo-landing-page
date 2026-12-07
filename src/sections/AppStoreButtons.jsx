import { APP_LINKS } from "../constants";
import { AppStoreIcon, GooglePlayIcon } from "../components/StoreLogos";
import { isAppDownloadAvailable } from "../context/AppDownloadContext";
import { useSchedulePickup } from "../context/SchedulePickupContext";

const buttonClass =
  "inline-flex w-full min-w-[200px] items-center justify-center gap-3 rounded-2xl bg-black px-6 py-3.5 font-bold text-white transition hover:bg-slate-900 sm:w-auto";

function AppStoreButtons({ className = "" }) {
  const { openSchedulePickup } = useSchedulePickup();
  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
        {isAppDownloadAvailable() && (
          <a href={APP_LINKS.android} download="cleenzo-user.apk" className={buttonClass}>
            <GooglePlayIcon className="h-8 w-8 shrink-0" />
            <span className="text-left leading-tight">
              <span className="block text-xs font-normal opacity-80">Direct download</span>
              Android APK
            </span>
          </a>
        )}
        <button type="button" onClick={() => openSchedulePickup()} className={buttonClass}>
          <AppStoreIcon className="h-8 w-8 shrink-0" />
          <span className="text-left leading-tight">
            <span className="block text-xs font-normal opacity-80">iPhone / iPad</span>
            Book on website
          </span>
        </button>
      </div>
      <p className="max-w-md text-xs opacity-80">
        Android may ask for permission to install the APK from your browser.
      </p>
    </div>
  );
}

export default AppStoreButtons;
