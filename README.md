# HatComics - Comic Community Platform

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app) that serves as a comic book community platform where users can create, share, and discuss posts about comics.

## Features

### Post Management

- **Create Posts**: Rich text editor with image upload support
- **Edit Posts**: In-place editing with 3-dots menu (owner only)
- **Delete Posts**: Secure deletion with confirmation (owner only)
- **Draft Support**: Save posts as drafts and publish later
- **Rich Content**: Support for headings, bold, italic, lists, quotes, and images

### User Interface

- **Dark Theme**: Modern dark UI with orange accents
- **Responsive Design**: Works on desktop and mobile devices
- **Dropdown Menus**: Shadcn UI components for consistent UX
- **Loading States**: Skeleton components for better UX

## Feature docs

- [Comic creator](docs/studio-creator.md) (`/studio/creator`): how it works, what is left to test, and how to extend it

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
