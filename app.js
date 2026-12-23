import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, where, orderBy, serverTimestamp, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = id => document.getElementById(id);
const authView = $("authView"), galleryView = $("galleryView");
let creating = false, currentUser = null, toastTimer;

function notify(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),3000); }
function setMessage(msg){ $("authMessage").textContent=msg; }
function firebaseReady(){ return firebaseConfig.apiKey !== "PASTE_API_KEY" && firebaseConfig.projectId !== "PASTE_PROJECT_ID"; }

if (!firebaseReady()) {
  setMessage("Setup required: add your Firebase Web App config in firebase-config.js, then reload this page.");
  $("authForm").addEventListener("submit", e=>{e.preventDefault();setMessage("First connect Firebase in firebase-config.js. See README.txt.");});
} else {
  const app=initializeApp(firebaseConfig), auth=getAuth(app), db=getFirestore(app), storage=getStorage(app);

  $("switchMode").addEventListener("click",()=>{
    creating=!creating;
    $("authTitle").textContent=creating?"Create your account":"Welcome back";
    $("authSubtitle").textContent=creating?"Create a private account for your gallery.":"Sign in to enter your private gallery.";
    $("authButtonText").textContent=creating?"Create account":"Enter gallery";
    $("switchText").textContent=creating?"Already have an account?":"New to NEXORA?";
    $("switchMode").textContent=creating?"Sign in":"Create account";
    $("password").autocomplete=creating?"new-password":"current-password";
    setMessage("");
  });

  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault(); setMessage("");
    const btn=$("authForm").querySelector("button"); btn.disabled=true;
    try {
      const email=$("email").value.trim(), password=$("password").value;
      if(creating) await createUserWithEmailAndPassword(auth,email,password);
      else await signInWithEmailAndPassword(auth,email,password);
    } catch(err){ setMessage(authError(err.code)); }
    finally{btn.disabled=false;}
  });

  $("logoutBtn").addEventListener("click",()=>signOut(auth));
  $("fileInput").addEventListener("change",async e=>{
    const files=[...e.target.files]; e.target.value="";
    if(!files.length||!currentUser)return;
    for(const file of files){
      if(!file.type.startsWith("image/")&&!file.type.startsWith("video/")){notify("Only image and video files are supported.");continue;}
      if(file.size>100*1024*1024){notify(file.name+" is over 100 MB. Choose a smaller file.");continue;}
      await uploadOne(file);
    }
    await loadGallery();
  });

  onAuthStateChanged(auth,async user=>{
    currentUser=user;
    if(user){authView.classList.add("hidden");galleryView.classList.remove("hidden");$("userLabel").textContent=user.email||"Your private space";await loadGallery();}
    else{galleryView.classList.add("hidden");authView.classList.remove("hidden");}
  });

  async function uploadOne(file){
    const safeName=file.name.replace(/[^\w.\-]/g,"_");
    const path=`users/${currentUser.uid}/${Date.now()}_${safeName}`;
    const storageRef=ref(storage,path), task=uploadBytesResumable(storageRef,file,{contentType:file.type});
    $("uploadProgress").classList.remove("hidden");
    try{
      await new Promise((resolve,reject)=>task.on("state_changed",snap=>{
        const pct=Math.round(snap.bytesTransferred/snap.totalBytes*100);
        $("progressBar").style.width=pct+"%";$("progressText").textContent=`Uploading ${file.name} · ${pct}%`;
      },reject,resolve));
      const url=await getDownloadURL(task.snapshot.ref);
      await addDoc(collection(db,"galleryItems"),{uid:currentUser.uid,name:file.name,path,url,type:file.type,createdAt:serverTimestamp()});
      notify("Uploaded: "+file.name);
    }catch(err){notify("Upload failed: "+friendlyError(err));}
    finally{$("uploadProgress").classList.add("hidden");$("progressBar").style.width="0%";}
  }

  async function loadGallery(){
    const grid=$("galleryGrid");grid.innerHTML="";
    try{
      const q=query(collection(db,"galleryItems"),where("uid","==",currentUser.uid),orderBy("createdAt","desc"));
      const snap=await getDocs(q);
      $("itemCount").textContent=snap.size;
      $("emptyState").classList.toggle("hidden",snap.size!==0);
      snap.forEach(item=>{
        const data=item.data(), card=document.createElement("article");card.className="media-card";
        let media;
        if((data.type||"").startsWith("video/")){media=document.createElement("video");media.controls=true;media.preload="metadata";media.playsInline=true;}
        else{media=document.createElement("img");media.alt=data.name||"Gallery image";media.loading="lazy";}
        media.src=data.url;
        const meta=document.createElement("div");meta.className="media-meta";
        const name=document.createElement("span");name.className="media-name";name.textContent=data.name||"Untitled";
        const del=document.createElement("button");del.className="delete-btn";del.textContent="Delete";del.addEventListener("click",()=>removeItem(item.id,data.path));
        meta.append(name,del);card.append(media,meta);grid.append(card);
      });
    }catch(err){notify("Could not load gallery: "+friendlyError(err));}
  }

  async function removeItem(id,path){
    if(!confirm("Delete this file from your gallery? This cannot be undone from this page."))return;
    try{await deleteObject(ref(storage,path));await deleteDoc(doc(db,"galleryItems",id));notify("File deleted.");await loadGallery();}
    catch(err){notify("Delete failed: "+friendlyError(err));}
  }
}

function authError(code){
 const map={"auth/email-already-in-use":"This email already has an account.","auth/invalid-email":"Enter a valid email address.","auth/weak-password":"Use a stronger password (at least 6 characters).","auth/invalid-credential":"Email or password is incorrect.","auth/network-request-failed":"Network issue. Check your internet connection.","auth/too-many-requests":"Too many attempts. Try again later."};
 return map[code]||"Something went wrong. Please try again.";
}
function friendlyError(err){return err?.message||"Please check your connection and Firebase setup.";}
