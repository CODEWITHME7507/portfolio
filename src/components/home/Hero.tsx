"use client";

import Image from "next/image";
import { motion, MotionConfig } from "framer-motion";
import ButtonLink from "@/components/ui/ButtonLink";

type Props = {
  name: string;
  initials: string;
  role: string;
  tagline: string;
  bio: string;
  avatarUrl: string | null;
};

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function Hero({
  name,
  initials,
  role,
  tagline,
  bio,
  avatarUrl,
}: Props) {
  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden">
        {/* Soft blue glow behind the content */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[40rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.3fr_1fr]">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="order-2 lg:order-1"
          >
            <motion.p
              variants={item}
              className="text-sm font-semibold uppercase tracking-widest text-accent"
            >
              Hello, I&apos;m
            </motion.p>

            <motion.h1
              variants={item}
              className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl"
            >
              {name}
            </motion.h1>

            <motion.p
              variants={item}
              className="mt-3 text-xl font-medium text-accent sm:text-2xl"
            >
              {role}
            </motion.p>

            <motion.p variants={item} className="mt-4 text-lg font-medium">
              {tagline}
            </motion.p>

            <motion.p variants={item} className="mt-4 max-w-xl text-muted">
              {bio}
            </motion.p>

            <motion.div variants={item} className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/projects">Explore My Projects</ButtonLink>
              <ButtonLink href="/resume" variant="secondary">
                Download Resume
              </ButtonLink>
              <ButtonLink href="/notes" variant="secondary">
                Explore Learning Resources
              </ButtonLink>
              <ButtonLink href="/contact" variant="secondary">
                Contact Me
              </ButtonLink>
            </motion.div>
          </motion.div>

          {/* Profile picture (set under Profile in the admin) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="order-1 flex justify-center lg:order-2"
          >
            <div className="rounded-full bg-gradient-to-br from-brand via-accent to-brand/30 p-1.5 shadow-2xl shadow-brand/30">
              <div className="relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-full bg-surface text-6xl font-bold text-accent sm:h-72 sm:w-72">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={`Photo of ${name}`}
                    fill
                    unoptimized
                    sizes="288px"
                    className="object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}