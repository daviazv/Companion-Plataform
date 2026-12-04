'use client';
import {useEffect} from 'react';
export function Theme(){useEffect(()=>{try{document.documentElement.classList.toggle('dark',localStorage.getItem('companion-theme')==='dark')}catch{}},[]);return null}
