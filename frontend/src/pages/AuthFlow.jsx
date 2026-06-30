import { useState, useEffect } from "react";
import OtpLogin from "./OtpLogin";
import ProfileForm from "./ProfileForm";

export default function AuthFlow({ setIsLoggedIn }) {

  const [newUserPhone, setNewUserPhone] = useState(null);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(()=>{
    const token = localStorage.getItem("token");
    const profileDone = localStorage.getItem("profileDone");

    if(token && profileDone){
      setLoggedIn(true);
      setIsLoggedIn(true);
    }
  },[]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("profileDone");
    setLoggedIn(false);
    setIsLoggedIn(false);
  };

  if (!loggedIn) {

    if (newUserPhone) {
      return (
        <ProfileForm
          phone={newUserPhone}
          onDone={()=>{
            localStorage.setItem("profileDone", "true");
            setLoggedIn(true);
            setIsLoggedIn(true);
          }}
        />
      );
    }

    return (
      <OtpLogin
        onNewUser={(phone)=>setNewUserPhone(phone)}
        onOldUser={()=>{
          localStorage.setItem("profileDone", "true");
          setLoggedIn(true);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  return (
    <div>
      <h2>Login Success ✅</h2>
      <button onClick={logout}>Logout</button>
    </div>
  );
}