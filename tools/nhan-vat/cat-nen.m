// catnen vào ra.png ... : tách người khỏi nền bằng Vision của macOS (14+)
#import <Vision/Vision.h>
#import <CoreImage/CoreImage.h>
int main(int c, char **v) { @autoreleasepool {
  CIContext *ctx = [CIContext context]; CGColorSpaceRef cs = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  for (int i = 1; i + 1 < c; i += 2) @autoreleasepool {
    NSURL *in = [NSURL fileURLWithPath:@(v[i])], *out = [NSURL fileURLWithPath:@(v[i+1])];
    CIImage *im = [CIImage imageWithContentsOfURL:in]; if (!im) { printf("hong %s\n", v[i]); continue; }
    VNImageRequestHandler *h = [[VNImageRequestHandler alloc] initWithCIImage:im options:@{}];
    VNGenerateForegroundInstanceMaskRequest *r = [VNGenerateForegroundInstanceMaskRequest new]; NSError *e = nil;
    if (![h performRequests:@[r] error:&e] || !r.results.firstObject) { printf("khong thay %s %s\n", v[i], e.localizedDescription.UTF8String ?: ""); continue; }
    VNInstanceMaskObservation *o = r.results.firstObject;
    CVPixelBufferRef pb = [o generateMaskedImageOfInstances:o.allInstances fromRequestHandler:h croppedToInstancesExtent:NO error:&e];
    if (!pb) { printf("loi %s %s\n", v[i], e.localizedDescription.UTF8String); continue; }
    [ctx writePNGRepresentationOfImage:[CIImage imageWithCVPixelBuffer:pb] toURL:out format:kCIFormatRGBA8 colorSpace:cs options:@{} error:&e];
    printf("ok %s %lu\n", v[i+1], (unsigned long)o.allInstances.count); CVPixelBufferRelease(pb);
  } } return 0; }
