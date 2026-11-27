import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Camera,
  Check,
  CheckCircle,
  ImagePlus,
  LoaderCircle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  User,
  X,
  ZoomIn,
} from "lucide-react";
import { getAllStates, getDistricts } from "india-state-district";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useAuth } from "../context/useAuth";
import { storage } from "../fb";

const states = getAllStates();
const today = new Date().toISOString().slice(0, 10);
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-50";

const getAge = (birthdate) => {
  if (!birthdate) return null;

  const [year, month, day] = birthdate.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - year;
  if (
    now.getMonth() + 1 < month ||
    (now.getMonth() + 1 === month && now.getDate() < day)
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
};

function Profile() {
  const { user, updateUser } = useAuth();
  const photoInput = useRef(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    profile_image: "",
    birthdate: "",
    state: "",
    district: "",
    city: "",
  });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);

  useEffect(() => {
    if (!user) return;
    // Refresh the profile form when the authenticated user changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      profile_image: user.profile_image || "",
      birthdate: user.birthdate || "",
      state: user.state || "",
      district: user.district || "",
      city: user.city || "",
    });
  }, [user]);

  useEffect(
    () => () => {
      if (selectedImage?.url) URL.revokeObjectURL(selectedImage.url);
    },
    [selectedImage],
  );

  useEffect(
    () => () => {
      if (croppedImage?.preview) URL.revokeObjectURL(croppedImage.preview);
    },
    [croppedImage],
  );

  const setField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleStateChange = (event) => {
    setForm((current) => ({
      ...current,
      state: event.target.value,
      district: "",
      city: "",
    }));
  };

  const handlePhotoSelection = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file to use as your profile photo.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Profile photos must be 10 MB or smaller.");
      return;
    }

    setError("");
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setSelectedImage({ file, url: URL.createObjectURL(file) });
  };

  const confirmCrop = async () => {
    if (!selectedImage) return;

    setError("");
    try {
      const image = await createImageBitmap(selectedImage.file);
      const size = 512;
      const scale = Math.max(size / image.width, size / image.height) * zoom;
      const width = image.width * scale;
      const height = image.height * scale;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Unable to prepare the photo crop.");

      context.drawImage(
        image,
        (size - width) * (0.5 + panX * 0.5),
        (size - height) * (0.5 + panY * 0.5),
        width,
        height,
      );
      image.close();

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Could not crop this image."));
          },
          "image/jpeg",
          0.88,
        );
      });
      setCroppedImage({
        blob,
        preview: URL.createObjectURL(blob),
      });
      setSelectedImage(null);
    } catch (cropError) {
      setError(cropError.message || "Could not prepare this image.");
    }
  };

  const cancelEditing = () => {
    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      profile_image: user.profile_image || "",
      birthdate: user.birthdate || "",
      state: user.state || "",
      district: user.district || "",
      city: user.city || "",
    });
    setSelectedImage(null);
    setCroppedImage(null);
    setEditing(false);
    setError("");
    setMessage("");
  };

  const saveProfile = async () => {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (form.state && !form.district) {
        throw new Error("Select a district for the chosen state.");
      }
      if (form.district && !form.city.trim()) {
        throw new Error("Enter a city for the selected district.");
      }

      const profileData = {
        name: form.name.trim(),
        birthdate: form.birthdate || null,
        state: form.state,
        district: form.district,
        city: form.city.trim(),
      };
      if (!profileData.name) {
        throw new Error("Please enter your full name.");
      }

      if (croppedImage) {
        const photoRef = ref(storage, `profile-images/${user.firebase_uid}.jpg`);
        await uploadBytes(photoRef, croppedImage.blob, {
          contentType: "image/jpeg",
        });
        profileData.profile_image = await getDownloadURL(photoRef);
      }

      await updateUser(profileData);
      setCroppedImage(null);
      setEditing(false);
      setMessage("Profile updated.");
    } catch (saveError) {
      setError(
        saveError.response?.data?.message ||
          saveError.message ||
          "Could not update your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <p className="text-slate-500">Loading profile...</p>
      </div>
    );
  }

  const avatarUrl = croppedImage?.preview || form.profile_image;
  const age = getAge(form.birthdate);
  const districts = form.state ? getDistricts(form.state) : [];

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setMessage("");
              setError("");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Pencil size={17} />
            Edit profile
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={saving}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              aria-label="Cancel editing"
              title="Cancel"
            >
              <X size={19} />
            </button>
            <button
              type="button"
              onClick={saveProfile}
              disabled={saving}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-60"
              aria-label="Save profile"
              title="Save"
            >
              {saving ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <Check size={20} />
              )}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
          <CheckCircle size={19} />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 bg-linear-to-r from-blue-700 via-blue-600 to-cyan-500 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div className="relative h-20 w-20 shrink-0">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-white/60 bg-white/20 text-3xl font-bold">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                form.name.charAt(0).toUpperCase() || "U"
              )}
            </div>
            {editing && (
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-slate-950 text-white shadow"
                aria-label="Choose profile photo"
                title="Change profile photo"
              >
                <Camera size={16} />
              </button>
            )}
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelection}
              className="hidden"
            />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-bold">{form.name || "User"}</h2>
            <p className="mt-1 truncate text-blue-100">{form.email || form.phone}</p>
          </div>
          {age !== null && (
            <div className="sm:ml-auto rounded-full border border-white/30 bg-white/15 px-4 py-2 text-sm font-medium">
              {age} years old
            </div>
          )}
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-2 md:p-8">
          <div>
            <label htmlFor="profile-name" className="mb-2 block text-sm font-semibold text-slate-700">
              Full name
            </label>
            <div className="relative">
              <User size={18} className="absolute left-4 top-3.5 text-slate-400" />
              <input
                id="profile-name"
                name="name"
                value={form.name}
                onChange={setField}
                readOnly={!editing}
                className={`${inputClass} pl-11`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-email" className="mb-2 block text-sm font-semibold text-slate-700">
              Email address
            </label>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-3.5 text-slate-400" />
              <input
                id="profile-email"
                value={form.email}
                readOnly
                className={`${inputClass} bg-slate-50 pl-11 text-slate-500`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-phone" className="mb-2 block text-sm font-semibold text-slate-700">
              Phone number
            </label>
            <div className="relative">
              <Phone size={18} className="absolute left-4 top-3.5 text-slate-400" />
              <input
                id="profile-phone"
                value={form.phone || "Not provided"}
                readOnly
                className={`${inputClass} bg-slate-50 pl-11 text-slate-500`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-birthdate" className="mb-2 block text-sm font-semibold text-slate-700">
              Date of birth
            </label>
            <div className="relative">
              <CalendarDays size={18} className="absolute left-4 top-3.5 text-slate-400" />
              <input
                id="profile-birthdate"
                name="birthdate"
                type="date"
                max={today}
                value={form.birthdate}
                onChange={setField}
                disabled={!editing}
                className={`${inputClass} pl-11`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-state" className="mb-2 block text-sm font-semibold text-slate-700">
              State
            </label>
            <select
              id="profile-state"
              name="state"
              value={form.state}
              onChange={handleStateChange}
              disabled={!editing}
              className={inputClass}
            >
              <option value="">Select state or union territory</option>
              {states.map((state) => (
                <option key={state.code} value={state.code}>{state.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="profile-district" className="mb-2 block text-sm font-semibold text-slate-700">
              District
            </label>
            <select
              id="profile-district"
              name="district"
              value={form.district}
              onChange={setField}
              disabled={!editing || !form.state}
              className={inputClass}
            >
              <option value="">Select district</option>
              {districts.map((district) => (
                <option key={district} value={district}>{district}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="profile-city" className="mb-2 block text-sm font-semibold text-slate-700">
              City
            </label>
            <div className="relative">
              <MapPin size={18} className="absolute left-4 top-3.5 text-slate-400" />
              <input
                id="profile-city"
                name="city"
                value={form.city}
                onChange={setField}
                disabled={!editing || !form.district}
                placeholder={form.district ? "Enter your city" : "Choose a district first"}
                className={`${inputClass} pl-11`}
              />
            </div>
          </div>
        </div>

        {editing && (
          <div className="flex items-center gap-2 border-t border-slate-100 px-6 py-4 text-sm text-slate-500 md:px-8">
            <ImagePlus size={17} />
            Choose a photo to preview and crop it before saving your profile.
          </div>
        )}
      </section>

      {selectedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="photo-crop-title"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="photo-crop-title" className="text-lg font-bold text-slate-900">
                Adjust profile photo
              </h2>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Cancel photo crop"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mx-auto mb-5 h-64 w-64 overflow-hidden rounded-full bg-slate-100">
              <img
                src={selectedImage.url}
                alt="Photo crop preview"
                className="h-full w-full object-cover"
                style={{
                  objectPosition: `${50 + panX * 50}% ${50 + panY * 50}%`,
                  transform: `scale(${zoom})`,
                }}
              />
            </div>

            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
              <ZoomIn size={16} />
              Zoom
            </label>
            <input
              type="range"
              min="1"
              max="2.5"
              step="0.05"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="mb-4 w-full accent-blue-600"
              aria-label="Photo zoom"
            />
            <div className="grid grid-cols-2 gap-4">
              <label className="text-sm text-slate-600">
                Horizontal position
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.05"
                  value={panX}
                  onChange={(event) => setPanX(Number(event.target.value))}
                  className="mt-2 w-full accent-blue-600"
                  aria-label="Horizontal crop position"
                />
              </label>
              <label className="text-sm text-slate-600">
                Vertical position
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.05"
                  value={panY}
                  onChange={(event) => setPanY(Number(event.target.value))}
                  className="mt-2 w-full accent-blue-600"
                  aria-label="Vertical crop position"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmCrop}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700"
              >
                <Check size={17} />
                Use photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
