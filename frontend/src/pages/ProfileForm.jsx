import { useState } from "react";
import axios from "axios";
import { Country, State, City } from "country-state-city";
import { User, MapPin, Calendar, Baby, Save, ArrowRight, UserCircle } from "lucide-react";

export default function ProfileForm({ phone, onDone }) {
  const [form, setForm] = useState({
    name: "",
    surname: "",
    gender: "",
    dob: "",
    country: "",
    state: "",
    city: "",
    maternityStatus: ""
  });

  const [loading, setLoading] = useState(false);

  // Logic remains the same as your code
  const countries = Country.getAllCountries();
  const states = State.getStatesOfCountry(form.country);
  const cities = City.getCitiesOfState(form.country, form.state);

  const handleSave = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/api/auth/complete-profile", {
        phone,
        ...form
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      localStorage.setItem("profileDone", "true");
      onDone();
    } catch (error) {
      console.error("Save Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Reusable Styling
  const inputStyle = "w-full px-4 py-3 rounded-xl border border-gray-100 focus:border-[#ff69b4] focus:ring-4 focus:ring-[#ff69b4]/10 outline-none transition-all duration-300 bg-gray-50/50 hover:bg-white";
  const labelStyle = "flex items-center gap-2 text-sm font-bold text-gray-600 mb-1.5 ml-1";

  return (
    <div className="animate-active">
      {/* Header Info */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center mb-4 border-2 border-dashed border-[#ff69b4]">
          <UserCircle size={40} className="text-[#ff69b4]" />
        </div>
        <h2 className="text-2xl font-extrabold text-gray-800">Final Step!</h2>
        <p className="text-gray-500 text-sm">Fill in your details to get started</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Name Fields */}
        <div className="space-y-1">
          <label className={labelStyle}><User size={16} /> Name</label>
          <input 
            placeholder="First Name"
            className={inputStyle}
            onChange={(e)=>setForm({...form, name:e.target.value})}
          />
        </div>

        <div className="space-y-1">
          <label className={labelStyle}><User size={16} /> Surname</label>
          <input 
            placeholder="Last Name"
            className={inputStyle}
            onChange={(e)=>setForm({...form, surname:e.target.value})}
          />
        </div>

        {/* Gender & Date */}
        <div className="space-y-1">
          <label className={labelStyle}><User size={16} /> Gender</label>
          <select 
            className={inputStyle}
            onChange={(e)=>setForm({...form, gender:e.target.value})}
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className={labelStyle}><Calendar size={16} /> Date of Birth</label>
          <input 
            type="date"
            className={inputStyle}
            onChange={(e)=>setForm({...form, dob:e.target.value})}
          />
        </div>

        {/* Location Selectors */}
        <div className="md:col-span-2 space-y-3">
          <label className={labelStyle}><MapPin size={16} /> Location</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select 
              className={inputStyle}
              onChange={(e)=>setForm({...form, country:e.target.value, state:"", city:""})}
            >
              <option value="">Select Country</option>
              {countries.map(c=>(
                <option key={c.isoCode} value={c.isoCode}>{c.name}</option>
              ))}
            </select>

            <select 
              className={inputStyle}
              disabled={!form.country}
              onChange={(e)=>setForm({...form, state:e.target.value, city:""})}
            >
              <option value="">Select State</option>
              {states.map(s=>(
                <option key={s.isoCode} value={s.isoCode}>{s.name}</option>
              ))}
            </select>

            <select 
              className={inputStyle}
              disabled={!form.state}
              onChange={(e)=>setForm({...form, city:e.target.value})}
            >
              <option value="">Select City</option>
              {cities.map(c=>(
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Status */}
        <div className="md:col-span-2 space-y-1">
          <label className={labelStyle}><Baby size={16} /> Maternity Status</label>
          <select 
            className={inputStyle}
            onChange={(e)=>setForm({...form, maternityStatus:e.target.value})}
          >
            <option value="">Maternity Status</option>
            <option value="Pregnant">Pregnant</option>
            <option value="Not Pregnant">Not Pregnant</option>
          </select>
        </div>

        {/* Submit */}
        <div className="md:col-span-2 pt-4">
          <button 
            onClick={handleSave}
            disabled={loading}
            className="w-full bg-[#D90166] hover:bg-[#ff69b4] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all duration-300 shadow-lg shadow-[#D90166]/20 active:scale-95 disabled:opacity-50"
          >
            {loading ? "Saving Profile..." : "Complete Setup"}
            {!loading && <ArrowRight size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}
