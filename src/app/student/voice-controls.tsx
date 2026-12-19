"use client";

import { useEffect, useRef, useState } from "react";

type Language = "en" | "hi" | "or";
type RecognitionResult = { 0: { transcript: string }; isFinal: boolean };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type RecognitionErrorEvent = { error: string };
type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionConstructor = new () => RecognitionLike;

const languageTag: Record<Language,string> = { en:"en-US", hi:"hi-IN", or:"or-IN" };
const voiceCopy = {
  en:{use:"Use voice",stop:"Stop mic",disclosure:"Your browser may process speech; this app does not save audio.",unsupported:"Voice input is not supported in this browser. You can type your question instead.",permission:"Microphone permission was not granted. You can type instead.",failed:"Voice input stopped. Please try again or type your question.",startFailed:"Voice input could not start. Please try again.",read:"Read aloud",stopRead:"Stop reading"},
  hi:{use:"आवाज़ से बोलें",stop:"माइक बंद करें",disclosure:"आपका ब्राउज़र आवाज़ को संसाधित कर सकता है; यह ऐप ऑडियो सहेजता नहीं है।",unsupported:"इस ब्राउज़र में आवाज़ से इनपुट उपलब्ध नहीं है। आप सवाल लिख सकते हैं।",permission:"माइक्रोफ़ोन की अनुमति नहीं मिली। आप सवाल लिख सकते हैं।",failed:"आवाज़ इनपुट रुक गया। फिर कोशिश करें या सवाल लिखें।",startFailed:"आवाज़ इनपुट शुरू नहीं हो सका। फिर कोशिश करें।",read:"जवाब सुनें",stopRead:"पढ़ना रोकें"},
  or:{use:"କଥା କହି ପଚାରନ୍ତୁ",stop:"ମାଇକ୍ ବନ୍ଦ କରନ୍ତୁ",disclosure:"ଆପଣଙ୍କ ବ୍ରାଉଜର୍ କଥାକୁ ପ୍ରକ୍ରିୟାକରଣ କରିପାରେ; ଏହି ଆପ୍ ଅଡିଓ ସଞ୍ଚୟ କରେ ନାହିଁ।",unsupported:"ଏହି ବ୍ରାଉଜରରେ କଥା ଇନପୁଟ୍ ଉପଲବ୍ଧ ନାହିଁ। ଆପଣ ଟାଇପ୍ କରିପାରିବେ।",permission:"ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ମିଳିଲା ନାହିଁ। ଆପଣ ଟାଇପ୍ କରିପାରିବେ।",failed:"କଥା ଇନପୁଟ୍ ବନ୍ଦ ହୋଇଗଲା। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ଟାଇପ୍ କରନ୍ତୁ।",startFailed:"କଥା ଇନପୁଟ୍ ଆରମ୍ଭ ହୋଇପାରିଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।",read:"ଉତ୍ତର ଶୁଣନ୍ତୁ",stopRead:"ପଢ଼ିବା ବନ୍ଦ କରନ୍ତୁ"}
};

export function VoiceInputButton({ language, disabled, onTranscript }: { language:Language; disabled:boolean; onTranscript:(text:string)=>void }) {
  const [listening,setListening]=useState(false);
  const [notice,setNotice]=useState("");
  const t=voiceCopy[language];
  const recognitionRef=useRef<RecognitionLike|null>(null);

  useEffect(()=>()=>{ recognitionRef.current?.stop(); },[]);

  function toggle() {
    if(listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const browser=window as unknown as {SpeechRecognition?:RecognitionConstructor;webkitSpeechRecognition?:RecognitionConstructor};
    const Constructor=browser.SpeechRecognition??browser.webkitSpeechRecognition;
    if(!Constructor) {
      setNotice(t.unsupported);
      return;
    }
    setNotice("");
    const recognition=new Constructor();
    recognition.lang=languageTag[language];
    recognition.continuous=false;
    recognition.interimResults=false;
    recognition.onresult=(event)=>{
      let transcript="";
      for(let i=event.resultIndex;i<event.results.length;i++) {
        const result=event.results[i];
        if(result.isFinal) transcript+=result[0]?.transcript??"";
      }
      if(transcript.trim()) onTranscript(transcript.trim());
    };
    recognition.onerror=(event)=>{
      setNotice(event.error==="not-allowed"?t.permission:t.failed);
      setListening(false);
    };
    recognition.onend=()=>setListening(false);
    recognitionRef.current=recognition;
    try { recognition.start(); setListening(true); }
    catch { setListening(false); setNotice(t.startFailed); }
  }

  return <div className="flex min-w-0 flex-col items-start gap-1">
    <button type="button" disabled={disabled} onClick={toggle} aria-pressed={listening}
      className={listening?"rounded-xl bg-rose-100 px-3 py-3 text-sm font-semibold text-rose-800":"rounded-xl border border-[var(--border)] px-3 py-3 text-sm font-semibold disabled:opacity-40"}>
      {listening?t.stop:t.use}
    </button>
    <span className="text-[10px] leading-4 text-[var(--muted)]">{t.disclosure}</span>
    {notice?<span role="status" className="max-w-48 text-[11px] text-rose-700">{notice}</span>:null}
  </div>;
}

export function ReadAloudButton({ text, language }: { text:string; language:Language }) {
  const [speaking,setSpeaking]=useState(false);
  useEffect(()=>()=>{ if(typeof window!=="undefined") window.speechSynthesis?.cancel(); },[]);
  function toggle() {
    if(typeof window==="undefined"||!("speechSynthesis" in window)) return;
    if(speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang=languageTag[language];
    utterance.onend=()=>setSpeaking(false);
    utterance.onerror=()=>setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }
  return <button type="button" onClick={toggle} className="mt-2 text-[11px] font-semibold text-violet-700">
    {speaking?voiceCopy[language].stopRead:voiceCopy[language].read}
  </button>;
}
