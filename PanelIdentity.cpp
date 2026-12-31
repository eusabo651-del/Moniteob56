#include "PanelIdentity.h"
#include <cstdint>
#include <cstdlib>
#include <cstring>
#ifdef __APPLE__
#include <CommonCrypto/CommonDigest.h>
#else
#include <openssl/sha.h>
#endif
static volatile const char kTitle[] __attribute__((used))="FF Panel 5656";
static volatile const char kChannel[] __attribute__((used))="";
static const uint8_t kSeal[32]={0xe3,0xb0,0xc4,0x42,0x98,0xfc,0x1c,0x14,0x9a,0xfb,0xf4,0xc8,0x99,0x6f,0xb9,0x24,0x27,0xae,0x41,0xe4,0x64,0x9b,0x93,0x4c,0xa4,0x95,0x99,0x1b,0x78,0x52,0xb8,0x55};
void PanelVerifyIdentity() {
    uint8_t bytes[sizeof(kTitle)+sizeof(kChannel)],digest[32];
    for(size_t i=0;i<sizeof(kTitle);++i)bytes[i]=kTitle[i];
    for(size_t i=0;i<sizeof(kChannel);++i)bytes[sizeof(kTitle)+i]=kChannel[i];
#ifdef __APPLE__
    CC_SHA256(bytes,sizeof(bytes),digest);
#else
    SHA256(bytes,sizeof(bytes),digest);
#endif
    if(std::memcmp(digest,kSeal,sizeof(digest))) std::abort();
}
const char* PanelTitle(){PanelVerifyIdentity();return const_cast<const char*>(kTitle);}
const char* PanelChannel(){PanelVerifyIdentity();return const_cast<const char*>(kChannel);}
