import React from 'react';
import { Zap, Github, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-[#090d16] text-slate-400 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center text-white">
            <Zap className="w-4 h-4 fill-white" />
          </div>
          <span className="text-lg font-bold text-slate-200">HackForge</span>
          <span className="text-xs text-slate-500 ml-2">v1.0.0</span>
        </div>

        <div className="flex items-center gap-6 text-sm">
          <Link to="/hackathons" className="hover:text-slate-200 transition-colors">
            Hackathons
          </Link>
          <a
            href="https://github.com/adiii637/HACKFORGE"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Github className="w-4 h-4" />
            GitHub
          </a>
        </div>

        <p className="text-xs text-slate-500 flex items-center gap-1">
          Built with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" /> for Hackathons worldwide
        </p>
      </div>
    </footer>
  );
};

export default Footer;
