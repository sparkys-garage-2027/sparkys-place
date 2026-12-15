// SHA-256 of the withdrawn public flyers and their source files. A renamed copy
// still matches. New or modified artwork always requires a staff member's review.
const withdrawn = new Set([
  '0321c83e5ef3ecd9696b5fedab525aba3ff2d1fed0508846892c98746a38cacf',
  '1be38bccc8f2bdfe92621288540bdc5c1a5c80f8b015cd7384242427be48d866',
  '5eeb8db38c53d1d1804547b162f1e68ee847719a05e27d86c67b46b3f09511e9',
  '6933cdd9b8500190066e3665df0794e786f9874a5b8ca4c398e946da51917a30',
  'a5969f63be1c3b936d467730d21778a286ca76ec21904ac303d94d67aa7edc2c',
  'aa1caea6bfd2d36ecb454f6106bc5f79ac37a2415893e25f89c2e87b8ebae0a3',
  'c987d33493dd4687d3775e899703c36cf87395e4cff906e5f8e67436078e7719',
  'cea6d143c2c1bf4b9eb23f460eb47d1a3d01c0bd6085c1d97fce3c1f440ba75f',
  'e2729179eff250a99b06b35f01da7865c9a025b32f3a58ea055ff9871e8fe9c8',
  'f106c7570a2bdccd492d5e19ba533e0a409661f70c16aa829db0b2891a0339ad',
  'f27b7262d23f0fda6664fa7870e7f54ead08f91cba05fba51d739b9bdab2b292',
  'feefc28d087e711a8090a7e80b4e58b94da9c56a5ac19128ce31c63b79764ddd',
  'ffe8483bfb469f955ec9911627fc2989a50b95b56b0c8349a6555bb7a266445c',
]);
export function retiredFlyer(filename: string) {
  return withdrawn.has(filename.split('.')[0]!);
}
