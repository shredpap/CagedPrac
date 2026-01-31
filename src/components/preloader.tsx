'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Preloader() {
  const [isVisible, setIsVisible] = useState(true)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    // Start animation after a brief delay
    const startDelay = setTimeout(() => {
      setIsReady(true)
    }, 100)

    // Hide preloader after 2.5 seconds
    const hideDelay = setTimeout(() => {
      setIsVisible(false)
    }, 2500)

    return () => {
      clearTimeout(startDelay)
      clearTimeout(hideDelay)
    }
  }, [])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950"
        >
          <div className="text-center">
            <motion.h1
              initial={{ 
                opacity: 0,
                filter: 'blur(10px)',
                letterSpacing: '0.1em'
              }}
              animate={{
                opacity: 1,
                filter: 'blur(0px)',
                letterSpacing: '0.3em'
              }}
              exit={{
                opacity: 0,
                filter: 'blur(8px)',
                letterSpacing: '0.5em'
              }}
              transition={{
                opacity: { duration: 0.6, ease: "easeInOut" },
                filter: { duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 },
                letterSpacing: { duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }
              }}
              className="font-montserrat font-semibold text-white text-2xl md:text-3xl lg:text-4xl tracking-wider"
            >
              Created by Shreyash
            </motion.h1>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
