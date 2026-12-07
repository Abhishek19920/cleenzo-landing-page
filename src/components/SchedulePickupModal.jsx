import { useEffect, useRef, useState } from "react";
import CleenzoLogo from "./CleenzoLogo";
import CampaignBookingSummary from "./campaign/CampaignBookingSummary";
import {
  confirmWebsiteHomeVisit,
  confirmWebsitePickup,
  fetchPickupSlots,
  requestManualWebsitePickup,
} from "../api/booking";
import { checkPincodeServiceability } from "../api/campaign";
import ManualStoreBookingPopup from "./ManualStoreBookingPopup";

const STEPS = [
  { id: 1, label: "Your Details" },
  { id: 2, label: "Services" },
  { id: 3, label: "Schedule" },
  { id: 4, label: "Confirm" },
];

const CITIES = ["Ghaziabad", "Noida", "Greater Noida"];

/** Doorstep garment collection — sofa/carpet/curtains use HOME_VISIT instead. */
const PICKUP_SERVICES = [
  "Dry Cleaning",
  "Wash & Fold",
  "Wash & Iron",
  "Premium Laundry",
  "Steam Iron",
  "Shoe Cleaning",
];

const HOME_VISIT_SERVICES = ["Sofa Cleaning", "Carpet Cleaning", "Curtain Cleaning"];

const PICKUP_BENEFITS = [
  "Free pickup from your doorstep",
  "24-hour express option available",
  "Pay only after service — no advance",
  "Live WhatsApp updates at every step",
];

const HOME_VISIT_BENEFITS = [
  "Technician visits your home",
  "Sofa, carpet & curtain cleaning on-site",
  "Quote confirmed after inspection",
  "Live WhatsApp updates at every step",
];

const emptyForm = {
  fullName: "",
  phone: "",
  city: "",
  addressLine: "",
  pincode: "",
  services: [],
  pickupDate: "",
  pickupTimeSlot: "",
  notes: "",
};

function nationalPhone(value) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits.slice(-10);
}

/**
 * @param {{ onClose: () => void, variant?: 'pickup' | 'home-visit', initialServices?: string[] }} props
 */
function SchedulePickupModal({ onClose, variant = "pickup", initialServices = [] }) {
  const isHomeVisit = variant === "home-visit";
  const servicesCatalog = isHomeVisit ? HOME_VISIT_SERVICES : PICKUP_SERVICES;
  const benefits = isHomeVisit ? HOME_VISIT_BENEFITS : PICKUP_BENEFITS;
  const [step, setStep] = useState(1);
  const [areaChecked, setAreaChecked] = useState(false);
  const [checkingArea, setCheckingArea] = useState(false);
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    services: Array.isArray(initialServices)
      ? initialServices.filter((s) => servicesCatalog.includes(s))
      : [],
  }));
  const [error, setError] = useState("");
  const [slots, setSlots] = useState(null);
  const [slotsError, setSlotsError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [manualOffer, setManualOffer] = useState(false);
  const [manualSending, setManualSending] = useState(false);
  const [manualSent, setManualSent] = useState(null);
  const [manualSendError, setManualSendError] = useState("");
  const dialogRef = useRef(null);
  const requestId = useRef("");
  const manualRequestId = useRef("");

  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.body.style.overflow;
    const trigger = document.activeElement;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  useEffect(() => {
    if (step !== 3 || slots) return undefined;
    let cancelled = false;
    setSlotsError("");
    fetchPickupSlots()
      .then((data) => {
        if (cancelled) return;
        setSlots(data);
        const first = (data.days || []).find((day) => day.bookable);
        if (first) {
          setForm((prev) => ({
            ...prev,
            pickupDate: prev.pickupDate || first.date,
          }));
        }
      })
      .catch((err) => {
        if (!cancelled) setSlotsError(err.message || "Could not load pickup slots.");
      });
    return () => {
      cancelled = true;
    };
  }, [step, slots]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const toggleService = (service) => {
    setForm((prev) => {
      const selected = prev.services.includes(service)
        ? prev.services.filter((item) => item !== service)
        : [...prev.services, service];
      return { ...prev, services: selected };
    });
    setError("");
  };

  const validateDetails = () => {
    if (form.fullName.trim().length < 2) return "Enter your full name.";
    if (!/^[6-9]\d{9}$/.test(nationalPhone(form.phone))) {
      return "Enter a valid 10-digit WhatsApp number.";
    }
    if (!form.city) return "Select your city.";
    if (form.addressLine.trim().length < 8) return "Enter your full pickup address.";
    if (!/^\d{6}$/.test(form.pincode.trim())) return "Enter a valid 6-digit pincode.";
    return "";
  };

  const goNext = async () => {
    if (step === 1 && !areaChecked) {
      if (!form.city || !/^\d{6}$/.test(form.pincode)) {
        setError("Select your city and enter a valid 6-digit pincode.");
        return;
      }
      setCheckingArea(true);
      try {
        const coverage = await checkPincodeServiceability(form.pincode, { city: form.city });
        if (coverage?.serviceable === false) {
          setError("This pincode is outside standard coverage. You can still enter your details for a manual booking request.");
          setAreaChecked(true);
          return;
        }
      } catch {
        // The full-address check runs again before scheduling.
      } finally {
        setCheckingArea(false);
      }
      setAreaChecked(true);
      setError("");
      return;
    }
    if (step === 1) {
      const message = validateDetails();
      if (message) {
        setError(message);
        return;
      }
      try {
        const coverage = await checkPincodeServiceability(form.pincode.trim(), {
          city: form.city,
          addressLine: form.addressLine.trim(),
        });
        if (coverage && coverage.serviceable === false) {
          setManualOffer(true);
          return;
        }
      } catch {
        /* API down — booking confirm still re-checks coverage */
      }
    }
    if (step === 2 && form.services.length === 0) {
      setError("Choose at least one service.");
      return;
    }
    if (step === 3 && (!form.pickupDate || !form.pickupTimeSlot)) {
      setError("Choose a pickup date and time slot.");
      return;
    }
    setError("");
    setStep((current) => Math.min(4, current + 1));
  };

  const confirm = async () => {
    const message = validateDetails();
    if (message || form.services.length === 0 || !form.pickupDate || !form.pickupTimeSlot) {
      setError(message || "Complete every step before confirming.");
      return;
    }
    if (!requestId.current) requestId.current = crypto.randomUUID();
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: nationalPhone(form.phone),
        city: form.city,
        addressLine: form.addressLine.trim(),
        pincode: form.pincode.trim(),
        pickupDate: form.pickupDate,
        pickupTimeSlot: form.pickupTimeSlot,
        services: form.services,
        notes: form.notes.trim() || undefined,
        clientRequestId: requestId.current,
      };
      const result = isHomeVisit
        ? await confirmWebsiteHomeVisit(payload)
        : await confirmWebsitePickup(payload);
      setConfirmation(result);
    } catch (err) {
      const text = err.message || "We could not complete the booking. Please try again.";
      if (/not serving|9999225311|manual booking/i.test(text)) {
        setManualOffer(true);
        return;
      }
      setError(text);
    } finally {
      setSubmitting(false);
    }
  };

  const sendToStore = async () => {
    const message = validateDetails();
    if (message) {
      setManualSendError(message);
      return;
    }
    if (!manualRequestId.current) manualRequestId.current = crypto.randomUUID();
    setManualSending(true);
    setManualSendError("");
    try {
      const result = await requestManualWebsitePickup({
        fullName: form.fullName.trim(),
        phone: nationalPhone(form.phone),
        city: form.city,
        addressLine: form.addressLine.trim(),
        pincode: form.pincode.trim(),
        notes: form.notes.trim() || undefined,
        clientRequestId: manualRequestId.current,
      });
      setManualSent(result);
    } catch (err) {
      setManualSendError(
        err.message || "Could not send to store. Please call 9999225311.",
      );
    } finally {
      setManualSending(false);
    }
  };

  const selectedDay = slots?.days?.find((day) => day.date === form.pickupDate);

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-white p-0"
      aria-labelledby="pickup-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
    >
      <div className="flex h-full min-h-0 flex-col lg:flex-row">
        <aside className="relative flex shrink-0 flex-col justify-between bg-gradient-to-b from-cleenzo-deep to-cleenzo px-5 py-4 text-white lg:w-[340px] lg:px-8 lg:py-8">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex rounded-lg bg-white px-2 py-1">
                <CleenzoLogo className="h-7 w-auto" width={120} height={54} />
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-3 py-1 text-sm text-white/80 hover:bg-white/10 lg:hidden"
              >
                Close
              </button>
            </div>
            <h2 id="pickup-modal-title" className="mt-3 text-2xl font-extrabold leading-tight lg:mt-16 lg:text-4xl">
              {isHomeVisit ? "Book a Home Visit." : "Book Your Free Pickup."}
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/90 lg:mt-4">
              {isHomeVisit
                ? "Takes 2 minutes. We’ll schedule a technician visit for sofa, carpet, or curtain cleaning."
                : "Takes 2 minutes. We’ll confirm within 30 minutes. Free pickup, free delivery."}
            </p>
            <ul className="mt-6 hidden space-y-3 text-sm lg:block">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs">
                    ✓
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="flex min-h-0 flex-1 flex-col bg-cleenzo-pale-bg">
          <div className="flex items-center justify-between px-5 py-4 text-sm text-slate-500 sm:px-10">
            <span>{isHomeVisit ? "Home visit · No payment now" : "Free pickup · No payment now"}</span>
            <button
              type="button"
              onClick={onClose}
              className="hidden rounded-full px-3 py-1 hover:bg-white lg:inline"
              aria-label="Close booking"
            >
              Close
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-10 sm:px-10">
            <ol className="mx-auto flex max-w-xl items-center justify-between">
              {STEPS.map((item, index) => {
                const active = step === item.id;
                const done = step > item.id || confirmation;
                return (
                  <li key={item.id} className="flex flex-1 items-center">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                          active || done
                            ? "bg-cleenzo text-white"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {item.id}
                      </span>
                      <span
                        className={`mt-2 text-center text-xs font-semibold ${
                          active ? "text-cleenzo" : "text-slate-500"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    {index < STEPS.length - 1 ? (
                      <span
                        className={`mx-2 mb-5 h-0.5 flex-1 ${
                          step > item.id ? "bg-cleenzo" : "bg-slate-200"
                        }`}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>

            <div className="mx-auto mt-8 max-w-xl">
              {confirmation ? (
                <Confirmation
                  confirmation={confirmation}
                  form={form}
                  onClose={onClose}
                  isHomeVisit={isHomeVisit}
                />
              ) : (
                <>
                  {step === 1 ? (
                    areaChecked
                      ? <DetailsStep form={form} setField={setField} isHomeVisit={isHomeVisit} />
                      : <AreaStep form={form} setField={setField} checking={checkingArea} />
                  ) : null}
                  {step === 2 ? (
                    <ServicesStep
                      form={form}
                      toggleService={toggleService}
                      services={servicesCatalog}
                      isHomeVisit={isHomeVisit}
                    />
                  ) : null}
                  {step === 3 ? (
                    <ScheduleStep
                      form={form}
                      setField={setField}
                      days={slots?.days || []}
                      selectedDay={selectedDay}
                      slotsError={slotsError}
                      isHomeVisit={isHomeVisit}
                    />
                  ) : null}
                  {step === 4 ? (
                    <ConfirmStep form={form} setField={setField} isHomeVisit={isHomeVisit} />
                  ) : null}

                  {error ? (
                    <p className="mt-4 text-sm font-medium text-red-600" role="alert">
                      {error}
                    </p>
                  ) : null}

                  <div className="mt-6 flex gap-3">
                    {step > 1 || areaChecked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          if (step === 1) setAreaChecked(false);
                          else setStep((current) => current - 1);
                        }}
                        className="rounded-2xl border border-slate-200 bg-white px-5 py-4 font-semibold text-slate-700"
                      >
                        Back
                      </button>
                    ) : null}
                    {step < 4 ? (
                      <button
                        type="button"
                        onClick={goNext}
                        disabled={checkingArea}
                        className="flex-1 rounded-2xl bg-cleenzo py-4 text-base font-bold text-white hover:bg-cleenzo-dark"
                      >
                        {checkingArea ? "Checking coverage…" : step === 1 && !areaChecked
                          ? "Check coverage" : step === 1 ? "Continue to services" : "Continue"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={confirm}
                        disabled={submitting}
                        className="flex-1 rounded-2xl bg-cleenzo py-4 text-base font-bold text-white hover:bg-cleenzo-dark disabled:opacity-60"
                      >
                        {submitting ? "Confirming…" : "Confirm booking"}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </div>

      {manualOffer ? (
        <ManualStoreBookingPopup
          form={form}
          sending={manualSending}
          sent={manualSent}
          sendError={manualSendError}
          onSendToStore={sendToStore}
          onClose={() => {
            setManualOffer(false);
            setManualSendError("");
          }}
        />
      ) : null}
    </dialog>
  );
}

function Field({ id, label, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-800">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-cleenzo/30";

function AreaStep({ form, setField, checking }) {
  return (
    <div>
      <h3 className="text-3xl font-black text-slate-900">Check service coverage</h3>
      {form.services.length > 0 && (
        <p className="mt-2 text-sm text-slate-600">Selected service · {form.services.join(", ")}</p>
      )}
      <div className="mt-6 space-y-4">
        <Field id="pickup-city" label="City *">
          <select
            id="pickup-city"
            disabled={checking}
            value={form.city}
            onChange={(e) => setField("city", e.target.value)}
            className={inputClass}
          >
            <option value="">Select your city</option>
            {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </Field>
        <Field id="pickup-pincode" label="Pincode *">
          <input
            id="pickup-pincode"
            disabled={checking}
            value={form.pincode}
            onChange={(e) => setField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="postal-code"
            className={inputClass}
          />
        </Field>
      </div>
    </div>
  );
}

function DetailsStep({ form, setField, isHomeVisit }) {
  return (
    <div>
      <h3 className="text-3xl font-black text-slate-900">Your details</h3>
      <p className="mt-2 text-sm font-semibold text-slate-700">{form.city} · {form.pincode}</p>
      <p className="mt-2 text-sm text-slate-500">
        {isHomeVisit
          ? "We’ll use this to schedule your home visit and send updates."
          : "We’ll use this to schedule your pickup and send updates."}
      </p>
      <div className="mt-6 space-y-4">
        <Field id="pickup-name" label="Full Name *">
          <input
            id="pickup-name"
            value={form.fullName}
            onChange={(e) => setField("fullName", e.target.value)}
            autoComplete="name"
            className={inputClass}
          />
        </Field>
        <Field id="pickup-phone" label="WhatsApp Number *">
          <input
            id="pickup-phone"
            value={form.phone}
            onChange={(e) => setField("phone", e.target.value)}
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91"
            className={inputClass}
          />
        </Field>
        <Field id="pickup-address" label="Full Address *">
          <textarea
            id="pickup-address"
            value={form.addressLine}
            onChange={(e) => setField("addressLine", e.target.value)}
            rows={3}
            placeholder="Flat/House no., Building, Society, Sector..."
            className={`${inputClass} resize-none`}
          />
        </Field>
      </div>
    </div>
  );
}

function ServicesStep({ form, toggleService, services, isHomeVisit }) {
  return (
    <div>
      <h3 className="text-3xl font-black text-slate-900">Services</h3>
      <p className="mt-2 text-sm text-slate-500">
        {isHomeVisit
          ? "Choose the at-home services you need. Final quote after site inspection."
          : "Tell us what you want collected. Pricing is confirmed after inspection."}
      </p>
      <div className="mt-6 grid gap-3">
        {services.map((service) => {
          const selected = form.services.includes(service);
          return (
            <button
              key={service}
              type="button"
              onClick={() => toggleService(service)}
              aria-pressed={selected}
              className={`rounded-2xl border px-4 py-4 text-left text-base font-semibold ${
                selected
                  ? "border-cleenzo bg-white text-cleenzo"
                  : "border-slate-200 bg-white text-slate-800"
              }`}
            >
              {service}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ScheduleStep({ form, setField, days, selectedDay, slotsError, isHomeVisit }) {
  return (
    <div>
      <h3 className="text-3xl font-black text-slate-900">Schedule</h3>
      <p className="mt-2 text-sm text-slate-500">
        {isHomeVisit ? "Pick a home visit time slot." : "Pick a doorstep collection slot."}
      </p>
      {slotsError ? (
        <p className="mt-4 text-sm font-medium text-red-600">{slotsError}</p>
      ) : null}
      {!days.length && !slotsError ? (
        <p className="mt-4 text-sm text-slate-500">Loading available slots…</p>
      ) : null}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            disabled={!day.bookable}
            onClick={() => {
              setField("pickupDate", day.date);
              setField("pickupTimeSlot", "");
            }}
            className={`min-w-[92px] rounded-2xl border px-3 py-3 text-sm font-semibold ${
              form.pickupDate === day.date
                ? "border-cleenzo bg-cleenzo text-white"
                : "border-slate-200 bg-white text-slate-800 disabled:opacity-40"
            }`}
          >
            {formatDay(day.date)}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {(selectedDay?.slots || [])
          .filter((slot) => slot.bookable)
          .map((slot) => (
            <button
              key={slot.slot}
              type="button"
              onClick={() => setField("pickupTimeSlot", slot.slot)}
              className={`rounded-2xl border px-3 py-4 text-sm font-semibold ${
                form.pickupTimeSlot === slot.slot
                  ? "border-cleenzo bg-cleenzo text-white"
                  : "border-slate-200 bg-white text-slate-800"
              }`}
            >
              {slot.slot}
            </button>
          ))}
      </div>
    </div>
  );
}

function ConfirmStep({ form, setField, isHomeVisit }) {
  return (
    <div>
      <h3 className="text-3xl font-black text-slate-900">Confirm</h3>
      <p className="mt-2 text-sm text-slate-500">
        {isHomeVisit
          ? "We’ll create your home visit with these details."
          : "We’ll create your pickup with these details."}
      </p>
      {isHomeVisit ? null : <CampaignBookingSummary />}
      <dl className="mt-6 space-y-3 rounded-2xl bg-white p-5 text-sm">
        <Row label="Name" value={form.fullName} />
        <Row label="WhatsApp" value={form.phone} />
        <Row label="City" value={form.city} />
        <Row label="Address" value={form.addressLine} />
        <Row label="Pincode" value={form.pincode} />
        <Row label="Services" value={form.services.join(", ")} />
        <Row
          label={isHomeVisit ? "Visit" : "Pickup"}
          value={`${formatDay(form.pickupDate)} · ${form.pickupTimeSlot}`}
        />
      </dl>
      <div className="mt-4">
        <Field id="pickup-notes" label={isHomeVisit ? "Visit notes" : "Pickup notes"}>
          <textarea
            id="pickup-notes"
            value={form.notes}
            onChange={(e) => setField("notes", e.target.value)}
            rows={3}
            placeholder={
              isHomeVisit
                ? "Gate code, sofa type, stains to check…"
                : "Gate code, landmark, or what to collect"
            }
            className={`${inputClass} resize-none`}
          />
        </Field>
      </div>
    </div>
  );
}

function Confirmation({ confirmation, form, onClose, isHomeVisit }) {
  return (
    <div>
      <h3 className="text-3xl font-black text-slate-900">
        {isHomeVisit ? "Home visit booked" : "Pickup booked"}
      </h3>
      <p className="mt-2 text-sm text-slate-500">
        Booking {confirmation.pickupNumber} is in the Cleenzo{" "}
        {isHomeVisit ? "home visit" : "pickup"} queue.
      </p>
      <dl className="mt-6 space-y-3 rounded-2xl bg-white p-5 text-sm">
        <Row label="Booking ID" value={confirmation.pickupNumber} />
        <Row label="Name" value={confirmation.customerName || form.fullName} />
        <Row label="WhatsApp" value={confirmation.customerPhone || form.phone} />
        <Row label="Address" value={confirmation.addressLine || form.addressLine} />
        <Row label="City" value={confirmation.city || form.city} />
        <Row label="Pincode" value={confirmation.pincode || form.pincode} />
        <Row
          label={isHomeVisit ? "Visit" : "Pickup"}
          value={`${confirmation.pickupDate || form.pickupDate} · ${confirmation.pickupTimeSlot || form.pickupTimeSlot}`}
        />
      </dl>
      <button
        type="button"
        onClick={onClose}
        className="mt-6 w-full rounded-2xl bg-cleenzo py-4 text-base font-bold text-white"
      >
        Done
      </button>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function formatDay(ymd) {
  if (!ymd) return "";
  const date = new Date(`${ymd}T00:00:00`);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

export default SchedulePickupModal;
