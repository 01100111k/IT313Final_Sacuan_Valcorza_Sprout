# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Tests

```bash
npm test            # all tests
npm run typecheck   # TypeScript check
```

The tests never contact the real server.

| File in `__tests__` | What it proves |
| --- | --- |
| `filterProducts-test.ts` | Search, category, and stock filters work together |
| `createSale-test.ts` | Totals, profit, and change are exact, and invalid sales are refused |
| `stockAlerts-test.ts` | Each stock alert is announced once, and again only when it becomes more serious |
| `CashierProductCard-test.tsx` | The card shows the right details and cannot sell more than the stock |
| `cashier-screen-test.tsx` | The Cashier shows data, an error with Try again, and filtered results, and redraws only what changed |
| `error-boundary-test.tsx` | A crashed screen shows a message, keeps the tabs, and can recover |

## Performance

The Cashier used to draw every product at once, and redraw every product card for each item added to the cart. It now uses a `FlatList`, a product card wrapped in `memo`, and an add function kept with `useCallback`.

| With 200 products | Before | After |
| --- | --- | --- |
| Cards drawn when the screen opens | 200 | 6 |
| Cards redrawn when one item is added | 200 | 1 |
| Time to open | about 210 ms | about 52 ms |
| Time to add one item | about 40 ms | about 4 ms |

Measured in Jest on a computer with React Compiler on, so times on a phone will differ. On a phone, `FlatList` also draws the next rows while the seller scrolls.

## Debugging story: the Cashier redrew every product

1. **Reproduce.** With 200 products, adding one item to the cart redrew all 200 cards.
2. **Locate.** React Compiler is on and should prevent this. Its log showed that it skipped `cashier.tsx`, with the message "Handle TryStatement with a finalizer ('finally') clause".
3. **Explain.** The checkout code uses `try…finally`, which this version of the compiler cannot process, so the whole screen lost its automatic optimization. Each card also received a new `onAdd` function on every redraw.
4. **Fix.** The card is wrapped in `memo`, and `onAdd` is kept with `useCallback`. A test now fails if adding one item redraws another card.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
