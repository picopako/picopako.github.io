        // The film lens changes at each cut. XR has its own projection, so
        // use a stable radius on the headset instead of the film's zoom.
        const px=(scenic?760:screen)*radius/Math.max(.014,d);
        if(scenic){
          if(water&&Math.abs(Z-this.plane)>.04)continue;
          if(px<1.2&&!water&&kind!==5)continue;
        }else
