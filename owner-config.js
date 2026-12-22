'use strict'
// Server-only scrypt verifiers for the initial sign-in. Password changes are stored in sv_admin.
module.exports={
  "id": "vidya.admin",
  "live": {
    "salt": "f1750a9ab69ccaa57b7251e12843324364886f6d5887bacb",
    "verifier": "2ecc868edcbce586ea0374f9739cb14f716f94f9d1a1fc28d44359d04b741f3b424c433b00f5590440747ce6f221e3a4e597223dc405b4e9c5ff6293fd75560b"
  },
  "local": {
    "salt": "4e965945a32ac3eab8ba38bedfc7fa56138cd5eaec493c8f",
    "verifier": "dff7c12338129457749bab3e4409c34d198956d1cc3c2e2ce3b496ab6bbf407cb500ee5857ec0730664eb89e518572e7c0180ba5696829165ca424cd2b58f6d0"
  }
}
