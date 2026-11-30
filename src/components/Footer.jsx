import React from 'react';
import NightspaceLogo from './NightspaceLogo';
import { Instagram, Music } from 'lucide-react';

export default function Footer({ onNavigateSection }) {
  return (
    <footer className="relative border-t border-[#F6F3EB]/12 bg-[#040605] pt-16 pb-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-10 pb-12 border-b border-[#F6F3EB]/12">
          <div className="md:col-span-2">
            <NightspaceLogo />
            <p className="mt-4 text-sm text-[#B8C2BC] max-w-md leading-relaxed">
              Craft mixology, elevated VIP hospitality, and late-night sound sanctuary.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.24em] text-[#D8AA54] mb-4">Navigation</h4>
            <ul className="space-y-2.5 text-sm text-[#B8C2BC]">
              {[
                ['Home', '#home'],
                ['About Us', '#about'],
                ['Experiences', '#experiences'],
                ['Signature Menu', '#drinks'],
                ['Upcoming Events', '#events'],
                ['Gallery', '#gallery'],
                ['Reserve Table', '#reserve'],
              ].map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(href);
                    }}
                    className="hover:text-[#F6F3EB] transition-colors"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.24em] text-[#D8AA54] mb-4">Connect &amp; Control</h4>
            <p className="text-sm text-[#B8C2BC] mb-2">777 Obsidian Blvd, Metro District</p>
            <p className="text-sm text-[#B8C2BC] mb-4">Thu – Sun · 19:00 – 04:00</p>
            <div className="flex items-center gap-3">
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection('#contact');
                }}
                className="p-2.5 rounded-xl bg-[#0D241C] border border-[#F6F3EB]/12 hover:border-[#D8AA54] text-[#F6F3EB] hover:text-[#D8AA54] transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="#music"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection('#music');
                }}
                className="p-2.5 rounded-xl bg-[#0D241C] border border-[#F6F3EB]/12 hover:border-[#D8AA54] text-[#F6F3EB] hover:text-[#D8AA54] transition-colors"
                aria-label="Music"
              >
                <Music className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B8C2BC]/70">
          <span>© {new Date().getFullYear()} NIGHTSPACE Bar &amp; Lounge.</span>
          <span>Where every night has a story.</span>
        </div>
      </div>
    </footer>
  );
}
