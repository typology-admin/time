import type { LodTier } from '../data/types/timeline'

export type Locale = 'en' | 'de' | 'sv' | 'fr' | 'es'

export const SUPPORTED_LOCALES: readonly { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'sv', label: 'Svenska' },
  { id: 'fr', label: 'Français' },
  { id: 'es', label: 'Español' },
] as const

export interface Messages {
  chrome: {
    signIn: string
    account: string
    about: string
    more: string
    compare: string
    export: string
  }
  language: {
    label: string
  }
  nav: {
    navigateTime: string
    deepTime: string
    deepTimeTitle: string
    year0: string
    year0Title: string
    now: string
    nowTitle: string
    zoomOut: string
    zoomIn: string
    minimizeNav: string
    showNav: string
    searchTimeline: string
    openChronicles: string
    zoom: string
  }
  theme: {
    light: string
    dark: string
    switchToLight: string
    switchToDark: string
  }
  dates: {
    bce: string
  }
  status: {
    loading: string
    loadingDetails: string
    loadingRelated: string
    loadingTheme: string
  }
  empty: {
    noEvents: string
  }
  tiers: Partial<Record<LodTier, string>>
  tierDescriptions: Partial<Record<LodTier, string>>
  modals: {
    common: {
      close: string
      done: string
      reset: string
    }
    about: {
      title: string
      closeAria: string
      lead: string
      exploreHeading: string
      exploreBody: string
      dataHeading: string
      dataIntro: string
      dataMid: string
      dataOutro: string
      donateHeading: string
      donateBody: string
      donateLink: string
      creditsHeading: string
      creditsIntro: string
      creditsOutro: string
    }
    auth: {
      signIn: string
      createAccount: string
      account: string
      signedInAs: string
      role: string
      signOut: string
      email: string
      password: string
      repeatPassword: string
      signingIn: string
      creatingAccount: string
      signUp: string
      noAccount: string
      hasAccount: string
      signupSent: string
      emailPlaceholder: string
      passwordPlaceholder: string
      repeatPasswordPlaceholder: string
      passwordMinPlaceholder: string
      viewerHintPersonal: string
      viewerHintSuggest: string
      editorHintGlobal: string
      editorHintReview: string
      errors: {
        emailRequired: string
        passwordRequired: string
        passwordMin: string
        passwordsMismatch: string
        signInFailed: string
        signUpFailed: string
      }
    }
    wikipedia: {
      kicker: string
      briefKicker: string
      timelineSpan: string
      loading: string
      loadError: string
      empty: string
      open: string
      moreDetails: string
      details: string
      milestones: string
      expandSheet: string
      collapseSheet: string
      wikipedia: string
      wikidata: string
      openWikidata: string
    }
    socialStory: {
      title: string
      kicker: string
      question: string
      secondSegment: string
      noSecondSegment: string
      cardKicker: string
      cardPreviewAria: string
      imageUrlPlaceholder: string
      reload: string
      googleImage: string
      segmentLink: string
      segmentLinkHint: string
      focusWindow: string
      sharedOverlap: string
      singleSpan: string
      previewViewport: string
      exportImage: string
      copyShareLink: string
      subheadSolo: string
      subheadPair: string
    }
    chronicles: {
      title: string
      kicker: string
      offsetLabel: string
      offsetOneYear: string
      offsetTenYears: string
      offsetHundredYears: string
      headlineOneYear: string
      headlineYearsAgo: string
      subhead: string
      cardKicker: string
      cardPreviewAria: string
      noHighlights: string
      focusWindow: string
      anchorNote: string
      previewViewport: string
      exportImage: string
      copyShareLink: string
      viewOnTimeline: string
      viewOnWikipedia: string
      loadingHighlights: string
      loadError: string
      yearOnly: string
      momentKinds: {
        birth: string
        death: string
        start: string
        end: string
        published: string
        composed: string
        created: string
        event: string
      }
    }
    tierColor: {
      title: string
      customHint: string
      defaultHint: string
    }
  }
}
