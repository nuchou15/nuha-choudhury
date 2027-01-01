// ============================================================
//  EDIT THIS FILE: it holds everything personal on the site.
//  Put images and videos in  public/images/  (names must match below).
// ============================================================
export const site = {
  name: 'Nuha Choudhury',
  tagline: 'Electrical Engineering. Power design and Digital/Analog design.',
  blurb:
    "I'm an ECE major at Olin College of Engineering interested in powering anything and everything. Click through to see some of my projects, or have fun playing a small game!",
  email: 'nuchou15@gmail.com',       // TODO: your real contact details
  phone: '(862) 267-5731',
  linkedin: 'https://linkedin.com/in/nuha-choudhury',
  github: 'https://github.com/nuchou15',
  resume: 'resume.pdf',            // put resume.pdf in the /public folder
  location: 'Olin College of Engineering',

  // Each project has a gallery. `media` items are shown in order:
  //   { src, alt }                     an image
  //   { src, type: 'video', alt }      a video
  //   { note }                         a placeholder card with text
  projects: [
    {
      title: 'Buck Controller Boards',
      tags: 'Buck converters · PCB design · 4 A outputs',
      desc: 'Two buck converter boards that power a robot\'s electronics, each delivering 4 A. One steps 48 V down to 5 V for the Cube and the servos, and the other provides 12 V for the Jetson. Fabrication is coming soon.',
      media: [
        { src: 'images/buck_pcb.png', alt: 'PCB layout of the buck controller boards' },
        { note: 'Fabricated board photos coming soon' }
      ]
    },
    {
      title: 'RC Moth Ornithopter',
      tags: 'Power system · Buck converter · Weight-optimized electronics',
      desc: 'I designed the power system for a remote-controlled moth ornithopter, working alongside a mechanical teammate to fit the moth\'s design. A buck converter steps the voltage down for the microcontroller, while the servos are monitored often so they never burn out. Every gram counts on something that flaps, so the whole system was built to keep weight as low as possible.',
      media: [
        { src: 'images/moth.png', alt: 'The RC moth ornithopter' },
        { src: 'images/moth_body.png', alt: 'The moth body with its electronics' }
      ]
    },
    {
      title: '32-bit RISC-V Processor on an FPGA',
      tags: 'SystemVerilog · RV32I · FPGA · Icarus Verilog',
      desc: 'For our Computer Architecture final, we built an unpipelined, multicycle 32-bit RISC-V processor that implements the RV32I base instruction set in synthesizable SystemVerilog. I designed the control and datapath logic around a Harvard architecture, with separate instruction and data memories and memory-mapped hardware peripherals. We wrote SystemVerilog testbenches and verified representative instructions in simulation with Icarus Verilog.',
      media: [{ src: 'images/processor_schematic.png', alt: 'Schematic of the RISC-V processor' }]
    },
    {
      title: 'Song Recognition',
      tags: 'Python · FFT · SystemVerilog · FPGA · I2S',
      desc: 'A system that listens to audio and works out which song is playing. In Python, I built an FFT engine and a database of pre-selected songs to compare against. On the FPGA, I wrote an I2S receiver in SystemVerilog that takes in the audio so the song can be recognized.',
      media: [
        { src: 'images/setup.png', alt: 'The song recognition test setup' },
        { src: 'images/test.mp4', type: 'video', alt: 'Video of the song recognition system being tested' }
      ]
    },
    {
      title: 'Handheld Radio and MP3 Player',
      tags: 'Arduino · C++ · DFPlayer Mini · RDA5807M · OLED',
      desc: 'A portable radio and MP3 player built around an Arduino, combining a DFPlayer Mini module and an RDA5807M FM receiver in one system. I wrote the C++ firmware for audio playback, FM tuning, user input and communication between the modules, and programmed an OLED display to show what you need to know. I also designed and manufactured a custom button interface for play/pause, track skip, rewind, mode switching and radio station selection.',
      media: [
        { src: 'images/mp3.png', alt: 'The finished handheld radio and MP3 player' },
        { src: 'images/development.png', alt: 'The player during development' }
      ]
    }
  ]
};
