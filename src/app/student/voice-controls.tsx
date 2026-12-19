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

export function VoiceInputButton({ language, disabled, onTranscript }: { language:Language; disabled:boolean; onTranscript:(text:string)=>void }) {
  const [listening,setListening]=useState(false);
  const [notice,setNotice]=useState("");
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
      setNotice("Voice input is not supported in this browser. You can type your question instead.");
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
      setNotice(event.error==="not-allowed"?"Microphone permission was not granted. You can type instead.":"Voice input stopped. Please try again or type your question.");
      setListening(false);
    };
    recognition.onend=()=>setListening(false);
    recognitionRef.current=recognition;
    try { recognition.start(); setListening(true); }
    catch { setListening(false); setNotice("Voice input could not start. Please try again."); }
  }

  return <div className="flex min-w-0 flex-col items-start gap-1">
    <button type="button" disabled={disabled} onClick={toggle} aria-pressed={listening}
      className={listening?"rounded-xl bg-rose-100 px-3 py-3 text-sm font-semibold text-rose-800":"rounded-xl border border-[var(--border)] px-3 py-3 text-sm font-semibold disabled:opacity-40"}>
      {listening?"Stop mic":"Use voice"}
    </button>
    <span className="text-[10px] leading-4 text-[var(--muted)]">Browser speech service; this app does not save audio.</span>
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
    {speaking?"Stop reading":"Read aloud"}
  </button>;
}
