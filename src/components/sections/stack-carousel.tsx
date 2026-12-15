'use client';

import Image from 'next/image';
import type { BrandLogo } from '@/data/portfolio-content';
import { EmblaCarousel } from '@/components/sections/embla-carousel';
import styles from './stack-carousel.module.scss';

const stackLabels = {
  nav: 'stack.carousel.label',
  prev: 'stack.carousel.prev',
  next: 'stack.carousel.next',
} as const;

type Props = {
  logos: BrandLogo[];
  className?: string;
};

export function StackCarousel({ logos, className }: Props) {
  return (
    <EmblaCarousel
      items={logos}
      getItemKey={(logo) => logo.id}
      getItemLabel={(logo) => logo.name}
      labels={stackLabels}
      tone="cinema"
      className={`${styles.carousel} ${className ?? ''}`.trim()}
      slideClassName={styles.stackSlide}
      dotsVariant="compact"
      renderSlide={(logo) => (
        <div className={styles.logoPlate}>
          <Image
            src={logo.src}
            alt={logo.name}
            width={200}
            height={80}
            unoptimized
            style={{ width: 'auto', height: 'auto' }}
            className={styles.logoImage}
          />
        </div>
      )}
    />
  );
}
